# Storyboard & Rencana Shot — *Masalah Bagus Popo* (Recreate Beat "Bingo")

Dokumen ini adalah rencana produksi resmi film pendek 2 menit (**2880 frame @ 24 fps = 120,0 detik**) hasil adaptasi struktur beat `references/bluey-reference/script-storyboard/bingo.md` menggunakan seluruh aset karakter kucing Halo kita sendiri, pustaka **71 Action Popo** (`blender/characters/popo/` & `blender/characters/*/gerak-popo/`), dan rig bicara/viseme 21 shape key (`SM_Rongga mulut`).

> **Prinsip Orisinalitas & Aset:** Seluruh dialog di bawah adalah **parafrase orisinal Bahasa Indonesia** (bukan transkrip verbatim episode mana pun). Film hanya menggunakan karakter kita (`Popo`, `Bambang`, `Belang`, `Bobol`, `Ido`); folder referensi `references/characters/bluey/` dan `references/characters/bingo/` tidak digunakan maupun disentuh.

---

## 1. Ringkasan Cerita & Pemeran

### Alur Cerita (7 Babak Padat)
1. **Pembuka Keluarga (S01):** Pagi ceria di ruang keluarga pastel; Popo menari bersama Bambang, Belang, Bobol, dan Ido.
2. **Teman Main Pergi & Dewasa Sibuk (S02–S03):** Bobol dan Ido pamit ikut Belang keluar rumah, sementara Bambang sibuk membetulkan tangki pipa air yang bocor di sudut servis.
3. **Main Sendiri Gagal / Canggung (S04–S08):** Popo sendirian di ruang keluarga luas; ia mencoba melempar-menangkap bola sendirian (bola menggelinding jauh), bermain tebak-tebakan di kursi tanpa lawan, hingga berjuang menghadapi wadah buah kulkas yang susah dibuka. Saat ia menghampiri Bambang, sang ayah masih lelah memegang tangki.
4. **Reframe "Masalah Bagus" (S09):** Belang yang kembali sebentar berlutut sejajar mata dan memeluk Popo dengan hangat, membingkai ulang rasa bosan: *yang dibutuhkan Popo bukan cuma teman main, melainkan satu "masalah bagus" untuk dipecahkan.*
5. **Misi Kecil Kartu, Puzzle, & Semut (S10–S13):** Popo duduk mengamati papan puzzle lantai yang kehilangan satu kepingan bintang, menemukan kartu petunjuk di dekat bantal, menelusuri tangga dan sudut dapur, lalu berhenti dalam close-up tenang menatap seekor semut kecil di piring hijau tepat di sebelah kepingan puzzle yang dicari.
6. **Bantuan Datang, Popo Sudah Bisa Memilih (S14):** Bambang selesai membetulkan tangki dan datang menawarkan diri untuk bermain, tetapi Popo sudah tersenyum bangga memegang temuannya dan justru mengajak Ayah melihat hasilnya.
7. **Penutup Berkumpul & Kartu Kredit (S15–S16):** Bobol, Ido, dan Belang kembali; seluruh keluarga berkumpul hangat di karpet puzzle lantai, ditutup dengan kartu kredit oranye-pastel.

### Pemeran & Skala Kanon
| Karakter | Peran | Sumber Rig (Salinan, Sumber Tidak Diubah) | Skala Kanon | Ciri Visual |
| --- | --- | --- | ---: | --- |
| **Popo** | Anak kecil pemeran utama | `characters/popo/bicara/Popo_Bicara.blend` | `0.70` | Kucing putih mungil, bulu dada krem, 4 jari, 21 shape key viseme |
| **Bambang** | Ayah / dewasa sibuk | `characters/bambang/gerak-popo/Bambang_Gerak_Popo.blend` | `1.18` | Kucing besar oranye-krem, kalung lonceng merah, 71 Action + viseme |
| **Belang** | Ibu / dewasa hangat | `characters/belang/gerak-popo/Belang_Gerak_Popo.blend` | `0.98` | Kucing dewasa calico belang tiga, 71 Action + viseme |
| **Bobol** | Kakak / teman main | `characters/bobol/gerak-popo/Bobol_Gerak_Popo.blend` | `0.72` | Kucing loreng oranye ceria, 71 Action + viseme |
| **Ido** | Adik / teman main | `characters/ido/gerak-popo/Ido_Gerak_Popo.blend` | `0.70` | Kucing hitam mungil, 71 Action + viseme |

---

## 2. Geografi Panggung, Pencahayaan Flat Pastel, & Sumbu 180 Derajat

- **Palet & Gaya:** Mengacu langsung pada `shared/backgrounds/living_room.jpg` dan `blender/tools/halo_cats/physical_props.py` (material `ShaderNodeEmission` flat pastel): lantai papan kayu hangat (`#F4C98E`), dinding krem-kuning bergaris vertikal (`#F8F0C6` / `#F2E7B3`), sofa koral (`#F29A8E`), karpet bundar pastel (`#F2DFC4` / `#E3B492`), kayu hangat (`#D58B5B` / `#F1BC84`), dan kulkas mint-pastel (`#CDE5DF`).
- **Pembagian Zona Panggung (terpisah bersih agar prop tidak bocor antar shot):**
  - **Zona A — Ruang Keluarga (`x ≈ 0`):** Karpet bundar, sofa koral, bantal lantai, papan puzzle, kursi, bola toska.
  - **Zona B — Pintu Keluar (`x ≈ +12`):** Dinding krem, kusen kayu & daun pintu berengsel (`doorframe`, `door_leaf`).
  - **Zona C — Sudut Dapur & Servis (`x ≈ -14`):** Meja kerja + tangki pipa bocor + kunci pas (`x ≈ -12.5`) dan kulkas pastel terbuka berisi wadah beri (`x ≈ -18.5`).
  - **Zona D — Tangga & Pagar (`x ≈ +24`):** Tangga kayu 3 undakan (`stairs`) dan pagar tangga (`balustrade`).
  - **Zona E — Kartu Penutup (`x ≈ +38`):** Panel grafis 3D oranye-pastel (`#F29A5A`) + emblem bintang puzzle.
- **Aturan Sumbu 180 Derajat & Akting:**
  - Seluruh kamera berada di sisi depan `-Y` menatap ke `+Y` (azimuth `-24°` s.d. `+22°`), tidak pernah melompati garis aksi 180°.
  - **Mata mendahului kepala (`Gaze` lead 2–3 frame):** Setiap tolehan karakter diawali geseran tulang `Gaze` sebelum rotasi `Head`.
  - **Diam tetap hidup:** Karakter yang sedang mendengar atau menunggu tetap memiliki ritme napas halus, kedip berkala (`Blink.L/R`), dan lirikan mata mengikuti lawan bicara atau benda.
  - **Viseme bicara:** Selama rentang dialog aktif, `Head["Mulut Manual"] = 1.0` dan shape keys `SM_Rongga mulut` (`Mouth A/I/U/E/O/MBP/FV/SZ/L/TD`) dianimasikan sinkron dengan suku kata dialog Bahasa Indonesia; saat jeda kembali ke ekspresi mulut (`Smile`/`Frown`/`Basis`).

---

## 3. Tabel Shot Lengkap (16 Shot · 2880 Frame · 120,0 Detik @ 24 fps)

| # | Kode | Frame (Durasi) | Padanan Beat `bingo.md` | Framing | Karakter Tampil | Action Pustaka 71 (Dipakai / Diadaptasi) | Ekspresi & Arah Mata | Dialog Parafrase Orisinal (ID) | Prop & Latar |
|---:|---|---|---|---|---|---|---|---|---|
| 1 | `S01` | F1–180 (`7,5s` / 180f) | `0:15` Pembuka keluarga — lompat menari | Wide | Popo, Bobol, Ido, Belang, Bambang | Popo: `AN_Popo_spin_star` + `AN_Popo_leap`; Bobol: `AN_Popo_06_sway`; Ido: `AN_Popo_12_kicks`; Belang & Bambang: `AN_Popo_laugh_together` | Ceria, `Kelopak Senyum`, mata Popo mengarah ke keluarga | **Popo:** "Pagi semuanya! Ayo kita main bareng hari ini!" | Ruang keluarga pastel, sofa koral, karpet bundar, jendela |
| 2 | `S02` | F181–360 (`7,5s` / 180f) | `0:30–0:45` Teman main pergi | Medium | Bobol, Ido, Belang, Popo | Bobol: `AN_Popo_47_point` + `AN_Popo_start_sprint`; Ido: `AN_Popo_delayed_chase`; Belang: `AN_Popo_49_present`; Popo: `AN_Popo_wait_left_behind` | Bobol/Ido antusias menuju pintu (`+X`); Popo melirik ke kanan, alis ragu | **Bobol:** "Popo, aku sama Ido ikut Ibu sebentar ya!" / **Popo:** "Lho, terus aku main sama siapa?" | Zona B: dinding krem, kusen & daun pintu terbuka |
| 3 | `S03` | F361–540 (`7,5s` / 180f) | `1:00–1:15` Dewasa sibuk pegang tangki | Medium | Bambang, Popo | Bambang: `AN_Popo_explain_to_hip` + `AN_Popo_table_hold_talk`; Popo: `AN_Popo_door_peek_turns` | Bambang kelopak setengah lelah, alis cemas; Popo menengadah ke kiri | **Bambang:** "Maaf ya, Po. Tangki air ini bocor, Ayah betulkan dulu." | Zona C: meja kerja, tangki pipa bocor, alat perbaikan |
| 4 | `S04` | F541–720 (`7,5s` / 180f) | `1:30–1:45` Sendiri terkejut & canggung | Wide | Popo | `AN_Popo_wake` + `AN_Popo_25_glance` + `AN_Popo_44_rub` | Mata lebar terkejut → lirik canggung kanan-kiri mendahului kepala | **Popo:** "Sepi sekali... Semua sibuk. Ya sudah, aku main sendiri saja." | Zona A: ruang keluarga luas kosong, Popo kecil di karpet |
| 5 | `S05` | F721–900 (`7,5s` / 180f) | Variasi gagal #1 — permainan dua orang sendiri | Medium | Popo | `AN_Popo_ball_push` + `AN_Popo_catch` + `AN_Popo_prone_follow_ball` | Semangat melempar → mata mengikuti bola menggelinding jauh → rebah lesu | **Popo:** "Lempar bola, lalu tangkap sendiri! Yah, malah menggelinding jauh..." | Zona A: karpet bundar + bola toska (`ball`) menggelinding ke `+X` |
| 6 | `S06` | F901–1080 (`7,5s` / 180f) | Variasi gagal #2 — rutinitas kursi canggung sendiri | Medium | Popo | `AN_Popo_chair` + `AN_Popo_ball_balance` + `AN_Popo_hold_doubt_gaze` | Alis naik canggung, menahan tatapan ragu, mulut `Frown` | **Popo:** "Main tebak-tebakan di kursi juga aneh kalau tidak ada lawannya..." | Zona A: kursi pastel (`chair`), bantal lantai (`cushion`), karpet |
| 7 | `S07` | F1081–1260 (`7,5s` / 180f) | `2:30–3:00` Variasi gagal #3 — benda rumah tidak kooperatif (kulkas) | Medium | Popo | `AN_Popo_table_peek` + `AN_Popo_plead_hands_cheek` + `AN_Popo_46_soften` | Mata pejam frustrasi di depan kulkas → mengintip wadah beri cemberut | **Popo:** "Aduh, wadah buah di kulkas susah dibuka! Kenapa semua rewel sih?" | Zona C2: kulkas pastel terbuka, rak, wadah beri pastel |
| 8 | `S08` | F1261–1440 (`7,5s` / 180f) | `2:00` & `4:00` Dewasa lelah & anak menengadah khawatir | Medium | Bambang, Popo | Bambang: `AN_Popo_table_hold_talk` + `AN_Popo_43_explain`; Popo: `AN_Popo_plead_hands_cheek` + `AN_Popo_hold_doubt_gaze` | Bambang kelopak setengah lelah; Popo menengadah alis khawatir | **Popo:** "Ayah, aku bosan sekali..." / **Bambang:** "Tunggu sebentar ya, Po. Pipa ini hampir beres." | Zona C1: meja kerja & tangki pipa bocor |
| 9 | `S09` | F1441–1656 (`9,0s` / 216f) | `2:15` & `3:45` Berlutut menenangkan — reframe "masalah bagus" | Medium-CU | Belang, Popo | Belang: `AN_Popo_kneel_touch_shoulder` + `AN_Popo_eye_level_talk`; Popo: `AN_Popo_head_pat_receive` + `AN_Popo_46_soften` | Belang lembut penuh senyum; Popo mata sayu → perlahan terbuka penasaran | **Belang:** "Bosan itu wajar, Po. Kadang kamu cuma butuh satu masalah bagus untuk dipecahkan." | Zona A: karpet ruang keluarga hangat |
| 10 | `S10` | F1657–1836 (`7,5s` / 180f) | `4:45–5:00` Duduk puzzle sendiri | Wide | Popo, Bambang (latar) | Popo: `AN_Popo_feline` + `AN_Popo_seated_answer`; Bambang: `AN_Popo_table_hold_talk` | Mata setengah berpikir menunduk ke papan puzzle lantai | **Popo:** "Masalah bagus... Coba lihat puzzle ini. Loh, satu kepingannya hilang!" | Zona A: papan puzzle lantai warna-warni + kepingan; Bambang jauh di belakang |
| 11 | `S11` | F1837–2016 (`7,5s` / 180f) | `5:15–5:20` Titik balik — terkejut & menemukan kartu misi | Medium | Popo | `AN_Popo_pickup` + `AN_Popo_47_point` | Mata lebar terkejut → alis naik berbinar, senyum antusias | **Popo:** "Aha! Ada kartu petunjuk di dekat bantal! Ini dia masalah bagusku!" | Zona A: papan puzzle, bantal lantai, kartu petunjuk bintang |
| 12 | `S12` | F2017–2196 (`7,5s` / 180f) | `5:30–5:45` Menelusuri misi: tangga & menoleh mencari | Medium | Popo | `AN_Popo_stairs_hesitate` + `AN_Popo_balustrade_turn` | Fokus menyelidik, mata mendahului kepala memindai bawah tangga | **Popo:** "Coba cek tangga dulu... lalu ke dekat dapur! Pasti kepingannya di sekitar sini." | Zona D: tangga kayu pastel & pagar tangga (`stairs`, `balustrade`), kartu petunjuk |
| 13 | `S13` | F2197–2376 (`7,5s` / 180f) | `6:00` CU menunduk fokus ke semut di piring hijau | CU Wajah | Popo | `AN_Popo_prone_follow_ball` (adaptasi fokus piring hijau) + `AN_Popo_46_soften` | Mata terkunci lembut ke semut & kepingan di piring hijau, napas tenang | **Popo:** "Wah... ada semut kecil di piring hijau! Dan kepingan puzzle-nya di sebelahnya!" | Zona A depan: karpet, piring hijau pastel, semut kecil & kepingan bintang |
| 14 | `S14` | F2377–2556 (`7,5s` / 180f) | `6:15–6:23` Menoleh bangga; bantuan datang saat Popo sudah memilih | Medium | Popo, Bambang | Popo: `AN_Popo_49_present` + `AN_Popo_explain_to_hip`; Bambang: `AN_Popo_43_explain` | Popo: dagu naik, `Kelopak Senyum`, bangga; Bambang: tersenyum lega | **Bambang:** "Tangkinya beres! Yuk main bareng!" / **Popo:** "Aku sudah ketemu sendiri, Yah! Sini lihat!" | Zona A: karpet, papan puzzle, Popo memperlihatkan piring & kepingan bintang |
| 15 | `S15` | F2557–2760 (`8,5s` / 204f) | `6:30` Penutup berkumpul di puzzle lantai | Wide | Popo, Bambang, Belang, Bobol, Ido | Popo: `AN_Popo_focus_art_and_person` + `AN_Popo_laugh_together`; Bobol & Ido: `AN_Popo_join_group_huddle`; Belang & Bambang: `AN_Popo_palms_respond` | Semua tersenyum (`Kelopak Senyum`), mata saling bertukar pandang hangat | **Bobol:** "Wah, Popo hebat!" / **Popo:** "Ternyata bosan jadi seru kalau ketemu masalah bagus!" | Zona A: seluruh keluarga berkumpul di sekitar papan puzzle lengkap |
| 16 | `S16` | F2761–2880 (`5,0s` / 120f) | `6:45` Kartu kredit oranye | Insert | *(Kartu penutup)* | Statis grafis 3D kartu penutup oranye-pastel | — | *(Kartu penutup)* "Masalah Bagus Popo — Selesai" | Zona E: panel oranye-pastel hangat dengan emblem bintang & bingkai |

---

## 4. Keluaran Paket Produksi (`characters/popo/video-bingo/`)

- `Bingo_Recreate.blend` — File adegan Blender 5.3 reproduksibel (`tools/halo_cats/build_bingo_recreate.py`), seluruh tekstur ter-pack, 5 rig karakter lengkap + 16 kamera shot + timeline marker + properti flat pastel.
- `shot.json` — Daftar 16 shot, rentang frame, durasi detik, daftar pemeran, Action pustaka sumber, dialog parafrase ID, subtitle timecode, dan daftar frame QA.
- `subtitles.srt` — Subtitle Bahasa Indonesia sinkron 24 fps.
- `Ringkas.png` — Lembar kontak QA `4×4` (16 tile = 1 frame kunci per shot dengan label & subtitle).
- `Pose.png` — Lembar kontak detail `4×2` (8 frame close-up viseme bicara, kontak, & ekspresi kunci).
- `Bingo_Recreate.mp4` — Video final H.264 24 fps (`404×302`, Cycles 42% 4 samples + subtitle terbaca di bagian bawah).
- `README.md` — Ringkasan teknis paket video.

---

## 5. Validasi Numerik, Inspeksi Visual QA, & Perintah Reproduksi

### A. Validasi Numerik (`--check`)
- `maxFootIK = 0,00005` (`<= 0,002`)
- `maxHandIK = 0,00005` (`<= 0,002`)
- `minFootWorldZ = 0,1470` (`>= 0,08`, 0 kaki amblas)
- `minCharSep = 0,805` (`>= 0,72`, 0 tabrakan karakter)
- `visemeHits = 17` dengan batas anti-tumpuk `sum(mouth_shape_keys) <= 1,05`
- `20/20` tekstur karakter ter-pack rapi di `Bingo_Recreate.blend` (`4,38 MB`).

### B. Ringkasan Temuan & Perbaikan QA Visual (2 Putaran)
1. **Viseme menumpuk di putaran awal:** diperbaiki dengan keyframe eksplisit seluruh 18 shape key mulut per fonem + interpolasi `LINEAR` + assert `vsum <= 1,05` di `--check`.
2. **Kelopak mata (`Kelopak Senyum = 0.45`):** diganti `Kelopak Senyum = 0.0` + `Squint Bawah = 0.22–0.30` untuk mood mata terbuka agar mata cerah khas 2D.
3. **Lantai terpotong di tepi bawah:** lantai papan kayu diperpanjang hingga `y = -7,2` sehingga penuh di semua kamera ortografik.
4. **Framing kepala & prop lantai tertutup subtitle (`S09`, `S10`, `S11`, `S12`, `S13`, `S14`, `S15`):** elevasi & skala ortografik kamera disesuaikan, skala papan puzzle/kartu/piring semut diperbesar dan dinaikkan di atas bilah subtitle, serta telinga Belang/Bambang masuk utuh.
5. **Kartu penutup `S16`:** subtitle overlay ganda dihapus agar teks 3D kartu oranye-pastel tampil bersih.
6. **Caption tile `Ringkas.png`:** dipersingkat agar nomor frame `[F...]` tidak terpotong.

### C. Perintah Reproduksi
```bash
BL=/home/bbliong/tools/blender-5.3.0-linux-x64/blender
FLAGS=(-b --factory-startup --disable-autoexec --python-exit-code 1)

# 1. Bangun .blend, shot.json, subtitles.srt, README.md
PYTHONDONTWRITEBYTECODE=1 "$BL" "${FLAGS[@]}" -P tools/halo_cats/build_bingo_recreate.py -- --build

# 2. Validasi numerik penuh
PYTHONDONTWRITEBYTECODE=1 "$BL" "${FLAGS[@]}" -P tools/halo_cats/build_bingo_recreate.py -- --check

# 3. Render streaming MP4 hemat disk (Cycles 42% 4 samples, subtitle crisp, 24 fps)
PYTHONDONTWRITEBYTECODE=1 "$BL" "${FLAGS[@]}" characters/popo/video-bingo/Bingo_Recreate.blend \
  -P tools/halo_cats/render_bingo_mp4.py -- --out characters/popo/video-bingo/Bingo_Recreate.mp4 --on-twos
```
