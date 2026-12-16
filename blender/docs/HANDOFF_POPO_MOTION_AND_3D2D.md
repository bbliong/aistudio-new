# Handoff & Roadmap Implementasi Animasi Popo, Rig Bicara, & Pipeline 3D-to-2D

Dokumen ini disiapkan sebagai panduan lengkap untuk melanjutkan pekerjaan di server / agen AI berikutnya pada branch `feature/shorts-pipeline`.

Baca terlebih dahulu:
- `AGENTS.md` (aturan kualitas animasi & verifikasi proyek)
- `.agents/skills/character-creation/SKILL.md` dan `.agents/skills/character-creation/references/animasi-popo.md`
- `references/bluey-reference/gerak-65/README.md` (katalog 65 klip / 71 latihan fisik)

---

## 1. Status Pekerjaan yang Sudah Selesai & Terverifikasi

### A. Paket Animasi, Studi Gerak, & Rig Bicara Popo
| Modul / Paket | Lokasi Hasil | Generator & Rig | Status |
| --- | --- | --- | --- |
| **Popo Expressive (192f)** | `characters/popo/bluey-motion/` (`Popo_Bluey_Expressive.blend`, `.mp4`, `Tangan.png`, `Kelopak-Senyum.png`, `Gerakan.png`) | `tools/halo_cats/bluey_popo_motion.py`, `popo_dance.py`, `popo_paws.py`, `render_bluey_popo.py`, `add_bingo_eyelids_popo.py` | ✅ Selesai (tangan 4 jari + shape keys `Tunjuk/Kepal/Buka/Genggam` + kelopak atas/bawah ala Bingo & `Kelopak Senyum`) |
| **Studi Gerak 8 Klip (406f)** | `characters/popo/studi-gerak/` (`Popo_Studi.blend`, `.mp4`, `studi.json`, `Pose.png`) | `tools/halo_cats/build_studies.py`, `study_actions.py`, `tools/studi_gerak.py` | ✅ Selesai — Klip `#06, #12, #25, #43, #44, #46, #47, #49` |
| **Popo Bicara & Emosi (GLB + Three.js)** | `characters/popo/bicara/` (`Popo_Bicara.blend`, `popo_bicara.glb`, `popo_bicara.json`, `ekspresi.json`, `index.html`, `player.js`, `Popo_Bicara.mp4`, `Popo_Ekspresi.mp4`) | `tools/halo_cats/build_popo_speech.py`, `package_speech.mjs`, `engine/halo_mouth.js`, `engine/popo_face_rig.js`, `engine/popo_expression.js`, `engine/lipsync.js` | ✅ Selesai (viseme A/I/U/E/O + konsonan + 8 emosi + lip-sync PCM audio + koordinasi tatapan/alis/kepala/telinga) |
| **Gerak Fisik 6 Latihan (518f)** | `characters/popo/gerak-fisik/` (`Popo_Fisik.blend`, `Popo_Fisik.mp4`, `Popo_Empat_Kaki.mp4`, `index.html`, `gerak.json`, `Pose.png`, `Empat_Kaki.png`) | `tools/halo_cats/build_physical.py`, `physical_actions.py`, `physical_props.py`, `physical_player.html.in`, `export_physical.ps1` | ✅ Selesai — Klip `#15` (lompat), `#37` (ambil bintang), `#18/#56` (tangkap & bawa bola), `#60/#17/#34` (naik-turun kursi), `#52/#05/#45` (gendong Ido), + `AN_Popo_feline` (4 kaki, duduk, rebah) |
| **Gerak Alami Kucing 4 Latihan (312f)** | `characters/popo/gerak-kucing/` (`Popo_Kucing.blend`, `.mp4`, `index.html`, `gerak.json`, `Pose.png`, `Ringkas.png`) | `tools/halo_cats/build_physical.py --cats`, `cat_actions.py`, `export_physical.ps1 -Cats` | ✅ Selesai — `AN_Popo_wake` (1–68), `AN_Popo_stretch` (69–136), `AN_Popo_wash` (137–222), `AN_Popo_pounce` (223–312) |
| **Gerak Lari Gelombang 1 — 18 Latihan (924f)** | `characters/popo/gerak-lari/` (`Popo_Lari.blend`, `Popo_Lari.mp4`, `index.html`, `gerak.json`, `Pose.png`, `Ringkas.png`, `README.md`) | `tools/halo_cats/build_physical.py --locomotion`, `locomotion_actions.py`, `physical_props.py`, `export_physical.ps1 -Locomotion` | ✅ Selesai & terverifikasi (`--locomotion --check` lolos ≤ 0,0001 IK error + render QA 108 frame OPTIX T4 + preview MP4 924f) — 7 lokomosi (`#07, #08, #23, #38, #54, #55, #59`), 5 akrobatik (`#13, #54, #63, #64×2`), 4 putaran (`#14, #16, #19, #24`), 2 merangkak (`#09, #20`) |
| **Gerak Benda Gelombang 2 — 13 Latihan (812f)** | `characters/popo/gerak-benda/` (`Popo_Benda.blend`, `Popo_Benda.mp4`, `index.html`, `gerak.json`, `Pose.png`, `Ringkas.png`, `README.md`) | `tools/halo_cats/build_physical.py --props`, `prop_actions.py`, `physical_props.py`, `export_physical.ps1 -Props` | ✅ Selesai & terverifikasi (`--props --check` lolos ≤ 0,0001 IK error + render QA 78 frame OPTIX T4 + preview MP4 812f) — 6 tumpuan (`#01, #02, #26, #29, #31, #53`), 7 benda (`#03, #27, #28, #40, #44 Benda, #48, #57`) |
| **Gerak Interaksi Gelombang 3 — 14 Latihan (860f)** | `characters/popo/gerak-interaksi/` (`Popo_Interaksi.blend`, `Popo_Interaksi.mp4`, `index.html`, `gerak.json`, `Pose.png`, `Ringkas.png`, `README.md`) | `tools/halo_cats/build_physical.py --interaction`, `interaction_actions.py`, `physical_props.py`, `export_physical.ps1 -Interaction` | ✅ Selesai & terverifikasi (`--interaction --check` lolos ≤ 0,0004 IK error + validasi numerik kontak/eyeline/anti-tembus + render 860 frame OPTIX T4 + QA 84 pose) — 4 angkat & gendong (`#03, #04×2, #64`), 10 interaksi 2/3 karakter (`#21, #32, #35, #36, #39, #42, #50, #58, #61, #62`) bersama salinan `ARM_Ido`, `ARM_Bobol`, `ARM_Belang` |
| **Gerak Akting Gelombang 4 — 8 Latihan (556f)** | `characters/popo/gerak-akting/` (`Popo_Akting.blend`, `Popo_Akting.mp4`, `index.html`, `gerak.json`, `Pose.png`, `Ringkas.png`, `README.md`) | `tools/halo_cats/build_physical.py --acting`, `acting_actions.py`, `physical_props.py`, `export_physical.ps1 -Acting` | ✅ Selesai & terverifikasi (`--acting --check` lolos ≤ 0,0001 IK error + validasi numerik gaze-lead/kontak pipi & pinggang/batas pitch/anti-tembus + render 556 frame OPTIX T4 + QA 48 pose) — 8 akting halus & fokus pandang (`#10, #11, #22, #30, #33, #41, #51, #65`) bersama salinan `ARM_Ido`, `ARM_Bobol` & properti baru `balustrade`, `drawing_sheet` |

### B. Pipeline 3D-to-2D Realtime Three.js & Seluruh Pemeran
| Komponen | Lokasi | Status |
| --- | --- | --- |
| **Engine 3D-to-2D NPR** | `rig-gambar/engine/three_2d_stage.js`, `rig-gambar/engine/three_2d_director.js`, `rig-gambar/poc-bingo-3d-2d.html` | ✅ Selesai — kamera telephoto 150mm, stepped 12 fps (*on twos*), screen-space 2D outline adaptif, bahu menyatu mulus ke badan (gradien 3D bind-pose lengan), garis dalam (poni, jaket–popok, lengan), kelopak mata ala Bingo per sisi (calico & bulu gelap), bayangan dagu |
| **11 Kucing Halo Expressive (192f)** | `characters/<id>/<id>_2d.glb` & `_meta.json` (`popo`, `bambang`, `belang`, `bobol`, `cupi`, `ido`, `ireng`, `pobi`, `pobo`, `poncat`, `pontu`) | ✅ Selesai — sumber `halo-mata-hitam/` (kecuali Cupi heterokromia yang sudah di-bake 2 tekstur mata kiri/kanan), tangan 4 jari berartikulasi, UV mata `Popo UV` utuh, swatch mulut/alis solid, kelopak mata per sisi |
| **Naoki v2 Pastel (192f)** | `shared/characters/naoki/naoki_2d.glb` & `naoki_2d_meta.json`, `blender/tools/halo_cats/build_naoki_2d.py` | ✅ Selesai — palet pastel serasi `shared/backgrounds/living_room.jpg` + kulit lebih cerah, normal mata diperbaiki, iris vektor 1024 px, jari kaki mungil, garis dalam poni & jaket–popok, sinkronisasi `Kelopak.L/R`, gerak 192f |
| **Bingo v1 & v2 NPR** | `references/characters/bingo/bingo_2d.glb`, `bingo_2d_npr.glb` | ✅ Selesai — versi v1 tetap utuh, versi v2 NPR terpisah |

---

## 2. Progres Katalog 71 Latihan (71/71 — 100% SELESAI)

- **Sudah diadaptasi dari katalog 71 latihan:** **71 latihan (100%)**
  - Studi gerak (`studi-gerak/`): `#06, #12, #25, #43, #44 (Interaksi: mengusap telapak, sumber 44–76), #46, #47, #49` (8)
  - Gerak fisik (`gerak-fisik/`): `#05, #15, #17, #18, #34, #37, #45, #52, #56, #60` (10)
  - Gerak lari Gelombang 1 (`gerak-lari/`): `#07, #08, #23, #38, #54 (lorong), #55, #59, #13, #54 (hindar bola), #63, #64 (melayang), #64 (tengkurap), #14, #16, #19, #24, #09, #20` (18)
  - Gerak benda Gelombang 2 (`gerak-benda/`): `#01, #02, #26, #29, #31, #53, #03 (Benda), #27, #28, #40, #44 (Benda: menahan benda di meja, sumber 0–44), #48, #57` (13)
  - Gerak interaksi Gelombang 3 (`gerak-interaksi/`): `#03 (Gendong), #04 (ayun), #04 (angkat dari bola), #64 (kursi ke pelukan), #21, #32, #35, #36, #39, #42, #50, #58, #61, #62` (14)
  - Gerak akting Gelombang 4 (`gerak-akting/`): `#10, #11, #22, #30, #33, #41, #51, #65` (8)
- **Gerakan alami kucing tambahan:** **5 rangkaian** (`AN_Popo_feline`, `AN_Popo_wake`, `AN_Popo_stretch`, `AN_Popo_wash`, `AN_Popo_pounce`)
- **Belum diimplementasikan:** **0 latihan** (`8 + 10 + 18 + 13 + 14 + 8 = 71/71`).
  > **Catatan audit daftar Gelombang 2:** Revisi sebelumnya menulis header Gelombang 2 = 14 (Tumpuan 6 + Benda "8") dengan 12 baris tertulis. Audit silang terhadap seluruh 71 entri `references/bluey-reference/gerak-65/latihan.json` membuktikan sisa Tumpuan = **6** dan sisa Benda = **7** (10 total Benda dikurangi 3 di `gerak-fisik` [`#18, #37, #56`], karena `#44` di `studi-gerak` hanya mencakup `#44 Interaksi` frame 44–76, belum `#44 Benda` frame 0–44 *Menahan benda di meja sambil berbicara*). Dengan memasukkan `#44` Benda, Gelombang 2 genap **13 latihan** dan jumlah katalog pas `36 + 13 + 14 + 8 = 71`.

### Gelombang 1 — Locomotion, Akrobatik, & Merangkak (Prioritas Tertinggi · 18/18 ✅ SELESAI)
Paket terverifikasi di `characters/popo/gerak-lari/` (`Popo_Lari.blend`, `Popo_Lari.mp4`, `Pose.png`, `Ringkas.png`, `gerak.json`, `index.html`, `README.md`) via `tools/halo_cats/locomotion_actions.py` + `build_physical.py --locomotion`.

- **Langkah & Lari (7/7 ✅):**
  - ✅ `#07` `AN_Popo_run_chase` (F1–48) — Lari samping dengan ancaman mendekat
  - ✅ `#08` `AN_Popo_stairs_hesitate` (F49–120) — Menuruni tangga lalu ragu
  - ✅ `#23` `AN_Popo_delayed_chase` (F121–184) — Berangkat disusul setelah jeda (partner `ARM_Ido`)
  - ✅ `#38` `AN_Popo_run_to_cam` (F185–236) — Lari ke arah kamera melewati tepi layar
  - ✅ `#54` `AN_Popo_hallway_duo` (F237–288) — Dua pelari dalam satu lorong (partner `ARM_Ido`)
  - ✅ `#55` `AN_Popo_run_front_read` (F289–340) — Membaca fase lari dari depan
  - ✅ `#59` `AN_Popo_start_sprint` (F341–384) — Bersiap lalu menyusul dari posisi diam
- **Lompatan & Akrobatik (5/5 ✅):**
  - ✅ `#13` `AN_Popo_spin_star` (F385–428) — Berputar lalu membuka pose bintang
  - ✅ `#54` `AN_Popo_side_dodge` (F429–472) — Melompat menyamping menghindari bola
  - ✅ `#63` `AN_Popo_bed_glide` (F473–520) — Luncuran dibantu dan pendaratan di kasur
  - ✅ `#64` `AN_Popo_air_float` (F521–560) — Melayang dari sudut bawah
  - ✅ `#64` `AN_Popo_prone_land` (F561–596) — Tengkurap setelah melayang
- **Putaran & Pivot (4/4 ✅):**
  - ✅ `#14` `AN_Popo_kick_pivot` (F597–660) — Menendang sambil berpindah poros
  - ✅ `#16` `AN_Popo_spin_brake` (F661–700) — Putar berulang lalu rem dengan lengan
  - ✅ `#19` `AN_Popo_back_to_side` (F701–744) — Langkah dari belakang ke samping
  - ✅ `#24` `AN_Popo_high_arm_sway` (F745–808) — Berayun dengan tangan tetap tinggi
- **Transisi Merangkak / 2 Kaki ↔ 4 Kaki (2/2 ✅):**
  - ✅ `#09` `AN_Popo_walk_to_crawl` (F809–876) — Dari jalan ke merangkak masuk kolong
  - ✅ `#20` `AN_Popo_crawl_to_stand` (F877–924) — Keluar dari kolong dan bangun dari jongkok

### Gelombang 2 — Tumpuan, Furnitur, & Interaksi Benda (13/13 ✅ SELESAI — hasil audit katalog 71 latihan)
Paket terverifikasi di `characters/popo/gerak-benda/` (`Popo_Benda.blend`, `Popo_Benda.mp4`, `Pose.png`, `Ringkas.png`, `gerak.json`, `index.html`, `README.md`) via `tools/halo_cats/prop_actions.py` + `build_physical.py --props`.

- **Tumpuan & Keseimbangan (6/6 ✅):**
  - ✅ `#01` `AN_Popo_ball_stand` (F1–48) — Berdiri dari bola yang menggelinding
  - ✅ `#02` `AN_Popo_table_peek` (F49–136) — Jongkok di belakang meja lalu muncul
  - ✅ `#26` `AN_Popo_ball_balance` (F137–196) — Menjaga keseimbangan di atas bola
  - ✅ `#29` `AN_Popo_chair_ride` (F197–244) — Duduk di kursi bergerak dengan tangan merapat
  - ✅ `#31` `AN_Popo_cheek_talk` (F245–316) — Berbicara dengan pipi menempel
  - ✅ `#53` `AN_Popo_low_rise_cross` (F317–364) — Bangkit dari posisi rendah lalu melintas
- **Benda (7/7 ✅):**
  - ✅ `#03` `AN_Popo_ball_bounce_duo` (F365–412) — Pantulan bersama di atas bola
  - ✅ `#27` `AN_Popo_ball_push` (F413–452) — Mendorong dan melepas bola
  - ✅ `#28` `AN_Popo_ball_stairs` (F453–536) — Bola turun tangga dan memantul di lantai
  - ✅ `#40` `AN_Popo_ball_peek` (F537–588) — Mengintip berulang di atas bola
  - ✅ `#44` `AN_Popo_table_hold_talk` (F589–640) — Menahan benda di meja sambil berbicara *(Benda, sumber 0–44; audit melengkapi `#44 Interaksi` di `studi-gerak`)*
  - ✅ `#48` `AN_Popo_book_release` (F641–704) — Dari memegang bacaan ke tangan bebas
  - ✅ `#57` `AN_Popo_push_chair_board` (F705–812) — Mendorong kursi sambil membawa papan

### Gelombang 3 — Interaksi Dua/Tiga Karakter & Gendong Lanjutan (14/14 ✅ SELESAI)
Paket terverifikasi di `characters/popo/gerak-interaksi/` (`Popo_Interaksi.blend`, `Popo_Interaksi.mp4`, `Pose.png`, `Ringkas.png`, `gerak.json`, `index.html`, `README.md`) via `tools/halo_cats/interaction_actions.py` + `build_physical.py --interaction`, memakai salinan rig sekunder `ARM_Ido`, `ARM_Bobol`, dan `ARM_Belang` tanpa mengubah paket aslinya.

- **Angkat & Gendong (4/4 ✅):**
  - ✅ `#03` `AN_Popo_carry_to_prone` (F1–64) — Dari gendongan tegak ke posisi tengkurap (partner `ARM_Ido` 0,48 + bola yoga)
  - ✅ `#04` `AN_Popo_swing_child` (F65–128) — Mengayun anak dengan dua tangan (partner `ARM_Ido` 0,48 + bola yoga)
  - ✅ `#04` `AN_Popo_lift_from_ball` (F129–188) — Mengangkat dari bola lalu membaringkan lagi (partner `ARM_Ido` 0,48 + bola yoga)
  - ✅ `#64` `AN_Popo_chair_to_hug` (F189–236) — Dari kursi ke pelukan sebelum melayang (partner `ARM_Ido` 0,48 + kursi)
- **Interaksi Sosial & Reaksi Bersama (10/10 ✅):**
  - ✅ `#21` `AN_Popo_eye_level_talk` (F237–300) — Menemani anak sejajar mata (partner `ARM_Ido` 0,76)
  - ✅ `#32` `AN_Popo_wait_left_behind` (F301–364) — Menunggu saat ditinggal (partner dewasa `ARM_Belang` 1,16)
  - ✅ `#35` `AN_Popo_laugh_together` (F365–428) — Tertawa bersahutan (partner `ARM_Bobol` 0,92)
  - ✅ `#36` `AN_Popo_kneel_touch_shoulder` (F429–500) — Berlutut dan menyentuh bahu anak (partner `ARM_Ido` 0,68)
  - ✅ `#39` `AN_Popo_head_pat_receive` (F501–572) — Menerima sentuhan di kepala (partner dewasa `ARM_Belang` 1,32)
  - ✅ `#42` `AN_Popo_door_peek_turns` (F573–624) — Mengintip dari pintu secara bergiliran (partner `ARM_Ido` 0,62 + kusen & daun pintu berengsel)
  - ✅ `#50` `AN_Popo_palms_respond` (F625–688) — Menanggapi teman dengan kedua telapak (partner `ARM_Bobol` 0,92)
  - ✅ `#58` `AN_Popo_let_runner_pass` (F689–748) — Membiarkan pelari lewat lalu diam (partner `ARM_Ido` 0,78 + bola yoga)
  - ✅ `#61` `AN_Popo_hug_two_stairs` (F749–804) — Merangkul dua anak di tangga (partner `ARM_Ido` 0,62 + `ARM_Bobol` 0,62 + tangga)
  - ✅ `#62` `AN_Popo_join_group_huddle` (F805–860) — Masuk ke kelompok dan merapat (partner `ARM_Bobol` 0,90 + `ARM_Ido` 0,78)

### Gelombang 4 — Akting Halus, Fokus Pandang, & Dialog (8/8 ✅ SELESAI — Katalog 71/71 Lengkap!)
Paket terverifikasi di `characters/popo/gerak-akting/` (`Popo_Akting.blend`, `Popo_Akting.mp4`, `Pose.png`, `Ringkas.png`, `gerak.json`, `index.html`, `README.md`) via `tools/halo_cats/acting_actions.py` + `build_physical.py --acting`, memakai salinan rig sekunder `ARM_Ido` dan `ARM_Bobol` serta properti baru `balustrade` dan `drawing_sheet` tanpa mengubah paket sumber.

- **Akting & Fokus Pandang (8/8 ✅):**
  - ✅ `#10` `AN_Popo_prone_follow_ball` (F1–56) — Mata mengikuti bola saat badan rebah (bola + karpet)
  - ✅ `#11` `AN_Popo_hold_doubt_gaze` (F57–116) — Menahan tatapan ketika ragu (karpet)
  - ✅ `#22` `AN_Popo_explain_to_hip` (F117–196) — Menjelaskan lalu bertolak pinggang (karpet; `IK_Hand.R` mengikuti `Hips`)
  - ✅ `#30` `AN_Popo_balustrade_turn` (F197–268) — Menoleh di balik pagar tangga (pagar tangga `balustrade`)
  - ✅ `#33` `AN_Popo_focus_art_and_person` (F269–340) — Berganti fokus antara gambar dan orang (partner `ARM_Bobol` 0,94 + meja gambar `drawing_sheet` + karpet)
  - ✅ `#41` `AN_Popo_plead_hands_cheek` (F341–408) — Memohon sambil menempelkan tangan ke pipi (karpet; `IK_Hand.L/R` mengikuti tulang `Head`)
  - ✅ `#51` `AN_Popo_redirect_invite_lr` (F409–484) — Mengalihkan ajakan dari kiri ke kanan (partner `ARM_Ido` 0,78 di kiri + `ARM_Bobol` 0,86 di kanan + karpet)
  - ✅ `#65` `AN_Popo_seated_answer` (F485–556) — Menjawab sambil tetap duduk (kasur `mattress`)

### Tahap 3 — Adaptasi Pustaka Gerak Popo (71 Action) & Rig Bicara/Viseme ke Seluruh Karakter Kompatibel (✅ SELESAI)
Audit lengkap 16 karakter (di luar referensi `bluey/` & `bingo/`) terdokumentasi di `docs/ADAPTASI-KARAKTER.md`, dengan generator & validator di `tools/halo_cats/adapt_popo_motion.py` serta unit test di `test/test_adaptasi_karakter.py`:

- **10 Karakter Kompatibel Penuh (✅ 10/10 SELESAI):** `bambang` (1,18), `belang` (0,98), `bobol` (0,72), `cupi` (0,96 — heterokromia utuh), `ido` (0,70), `ireng` (1,00), `pobi` (0,70), `pobo` (0,70), `poncat` (0,70), `pontu` (0,70).
  - Seluruhnya memiliki 38/38 tulang identik `ARM_Popo` (`max_loc_diff = 0.0000`, constraint IK identik).
  - Hasil per karakter di `characters/<nama>/gerak-popo/`: `<Nama>_Gerak_Popo.blend` (`1,98–2,18 MB`, tekstur ter-pack, 71 Action `AN_Popo_*` di NLA track `Gerak Popo` frame `1–4388`, 21 shape key viseme `SM_Rongga mulut`, tangan 4 jari `SM_Lengan.L/R`, kelopak `BingoLid_*` + `Kelopak Senyum`), `gerak.json`, `README.md` (termasuk daftar Action yang membutuhkan properti/partner di adegan), dan `Ringkas.png` (`4×4` = 16 pose QA: 14 sampel dari 7 paket gerak + 2 close-up viseme `Mouth A`/`Mouth O`).
  - File sumber `<Nama>_Halo.blend` di `halo/` maupun `halo-mata-hitam/` **tidak diubah**.
  - Validasi `--check` **10/10 LOLOS** (`footIK <= 0,00006`, `handIK <= 0,00008`, `minFootLocalZ = 0,2099`, 0 tulang hilang, viseme & driver 4 jari & rantai shader mata `TEX_IMAGE` lolos).
- **1 Karakter Tidak Kompatibel Langsung (Rig Manusia Terpisah):** `naoki` (`ARM_Naoki` 31 tulang; hilang 8 tulang telinga/ekor `Ear.L/R`, `EarTip.L/R`, `Tail.01..04`; ekstra `Neck`; rest-pose berbeda besar `0,258–0,307`; sudut A-pose lengan lebar; tidak memiliki `SM_Kepala`, `SM_Rongga mulut`, `SM_Mata.L/R`, `SM_Lengan.L/R`, 7 properti kelopak, dan 4 properti jari; harus memakai jalur manusia terpisah di `tools/naoki_v2/` + retarget FK world-space seperti `build_naoki_2d.py`).
- **5 Karakter Tidak Kompatibel (Sprite-Only 2D Tanpa `.blend`):** `babi` (Landak), `cimpuis` (Sugar Glider Abu-Abu), `gemas` (Mazz), `kukka` (Kukka), `maung` (Maung) — hanya memiliki aset sprite PNG 2D untuk `engine/rig.js`.

### Tahap 4 — Film Pendek 2 Menit *"Masalah Bagus Popo"* (Recreate Beat "Bingo", ✅ SELESAI)
Dokumentasi storyboard & shot list lengkap di `docs/VIDEO-BINGO-RECREATE.md`, generator reproduksibel di `tools/halo_cats/build_bingo_recreate.py`, komposer subtitle & contact sheet di `tools/halo_cats/compose_bingo_video.py`, streaming renderer hemat disk di `tools/halo_cats/render_bingo_mp4.py`, serta unit test di `test/test_video_bingo.py`:

- **Paket Produksi (`characters/popo/video-bingo/`):**
  - `Bingo_Recreate.blend` (`4,38 MB`, 20 tekstur ter-pack, 5 rig lengkap salinan `Popo`/`Bambang`/`Belang`/`Bobol`/`Ido` tanpa mengubah file sumber, 5 zona latar flat pastel bergaya `living_room.jpg`, 16 kamera ortografik menjaga sumbu 180°, timeline `1–2880` @ `24 fps` = `120,0 detik`).
  - Memakai **22 Action pustaka Popo** (`studi-gerak`, `gerak-fisik`, `gerak-lari`, `gerak-benda`, `gerak-interaksi`, `gerak-akting`) + lip-sync viseme Bahasa Indonesia (`SM_Rongga mulut`, kurva `LINEAR` anti-tumpuk) + gaze-lead + kedip berkala.
  - `shot.json`, `subtitles.srt`, `README.md`, `Ringkas.png` (`4×4` = 16 shot), `Pose.png` (`4×2` = 8 detail ekspresi/viseme/kontak), dan `Bingo_Recreate.mp4` (`H.264`, `404×302`, `24 fps`, `2880` frame = `120,0 detik`, subtitle parafrase orisinal ID).
- **Validasi Numerik (`--check`):** **LOLOS** (`maxFootIK = 0,00005`, `maxHandIK = 0,00005`, `minFootWorldZ = 0,1470`, `minCharSep = 0,805`, `visemeHits = 17`, total bobot viseme ≤ `1,05`, 20/20 tekstur ter-pack).

### Tahap 5 — Pustaka Scene Gaya Bluey *"Peta Bintang Ruang Tamu"* (16 Shot · 6 Framing · 3 Angle · Sumbu 180°, ✅ SELESAI)
Dokumentasi shot list, aturan sumbu 180°/eyeline, dan panduan pakai ulang di `docs/SCENE-LIBRARY.md`, generator + validator reproduksibel di `tools/halo_cats/build_scene_library.py`, serta unit test di `test/test_scene_library.py`:

- **Paket Produksi (`characters/popo/scene-library/`):**
  - `Scene_Library.blend` (`3,21 MB`, 16 tekstur ter-pack, 4 rig lengkap salinan `Popo`/`Cupi` heterokromia/`Bambang`/`Bobol` tanpa mengubah file sumber, 1 lokasi tunggal Ruang Keluarga Pastel lengkap dengan langit-langit & lis mahkota untuk sudut rendah/tinggi, 16 kamera perspektif telephoto `46–116 mm`, timeline `1–960` @ `24 fps` = `40,0 detik`).
  - **Cakupan lengkap 6 framing:** Wide (`2`), Long (`2`), Medium (`3`), MCU (`4`), CU (`3`), Insert (`2`); **3 angle:** Sejajar Mata (`9`), Rendah (`3`, `+13°..+15°`), Tinggi (`4`, `-34°..-16°`).
  - **Kontinuitas sumbu 180° & eyeline match:** Seluruh 16 kamera pada sisi Selatan (`Y ≤ -2,91 < 0,35`), arah layar konsisten (`Popo`/`Bobol` kiri → kanan, `Cupi`/`Bambang` kanan → kiri), **3 pasangan shot/reverse-shot** (`S04↔S05`, `S08↔S09↔S10`, `S13↔S14`) + **2 rantai insert** (`S05→S06`, `S11→S12`), memakai **18 Action unik** dari katalog 71 gerak Popo + rig viseme bicara.
  - `shot.json`, `README.md`, `Ringkas.png` (`4×4` = 16 shot berlabel framing + angle + arah eyeline), `Pose.png` (`4×2` = 8 panel pasangan eyeline/angle/insert).
- **Validasi Numerik (`--check`):** **LOLOS** (`maxCamY = -2,91 < 0,35`, `maxFootIK = 0,00004`, `maxHandIK = 0,00007`, `minFootWorldZ = 0,1470`, `minCharSep = 0,785`, sightline raycast bersih, proyeksi 3D head/gaze eyeline lolos, `visemeHits = 13`, 16/16 tekstur ter-pack).

### Tahap Lanjutan Berikutnya — Ekspor Pustaka Klip Reusable & Rig Bicara Web (Three.js)
1. Ekspor setiap Action Popo (`AN_Popo_leap`, `AN_Popo_feline`, `AN_Popo_wake`, `AN_Popo_pounce`, dst.) menjadi pustaka klip animasi ringan terpisah (`animations/*.glb` atau JSON track tulang) yang bisa di-*load* dan di-*crossfade* di `engine/three_2d_stage.js` pada seluruh 11 kucing Halo.
2. Sambungkan shape keys viseme `SM_Rongga mulut` pada 10 kucing Halo ke ekspor GLB web (`engine/popo_face_rig.js`, `engine/halo_mouth.js`) serta buat jalur retarget FK & viseme manusia khusus untuk Naoki di `tools/naoki_v2/`.

---

## 3. Panduan Kerja & Perintah Siap Pakai untuk Agen Server

### A. Menggali Penanda Pose Sebelum Membuat Action Baru
```powershell
# Cari latihan berdasarkan kata kunci atau ID (tidak butuh file video sumber)
python tools/studi_gerak.py --latihan lari
python tools/studi_gerak.py --latihan 07 --fps 24 --awal 1
python tools/studi_gerak.py --latihan 13 --fps 24 --awal 1
```

### B. Standar Rig & Konvensi Animasi Popo (`ARM_Popo`, 38 Tulang)
- **Sumber rig dasar untuk semua latihan baru:** `characters/popo/bluey-motion/Popo_Bluey_Expressive.blend` (jangan menimpa file sumber ini; selalu bangun ke folder latihan baru).
- **Kontrol utama:**
  - `Root` (translasi lompatan/putar global) dan `Hips` (pergeseran tumpuan berat lokal)
  - `IK_Foot.L` / `IK_Foot.R` + `Pole_Knee.L/R` (kunci telapak kaki di lantai, cek 1 frame sebelum & sesudah kontak)
  - `IK_Hand.L` / `IK_Hand.R` (`IK = 1` saat memegang/menumpu) + `Pole_Elbow.L/R`
  - `Hand.L` / `Hand.R` Custom Properties: `Tunjuk`, `Kepal`, `Buka`, `Genggam` (0–1)
  - `Head` Custom Properties: `Kelopak Senyum`, `Kelopak Atas.L/R`, `Kelopak Bawah.L/R`, `Squint Bawah.L/R`, `Blink.L/R`, `Jaw Open`, `Mulut Manual`
  - `Gaze` (arahkan tatapan 2–3 frame mendahului rotasi kepala)
  - `Tail.01..04` & `Ear.L/R` (follow-through & settle dengan jeda bertahap)
- **Pola implementasi yang disarankan:**
  1. Tambahkan modul koreografi baru (mis. `tools/halo_cats/locomotion_actions.py`) mengikuti struktur `physical_actions.py` & `cat_actions.py` (tiap Action mulai frame 1, disusun ke NLA track + kamera marker + `gerak.json` + `index.html` dari `physical_player.html.in`).
  2. Daftarkan mode baru di `tools/halo_cats/build_physical.py` (seperti `--cats`) dan `tools/halo_cats/export_physical.ps1`.
  3. Tambahkan unit test di `test/test_gerak_fisik.py` yang memeriksa rentang frame, kontak kaki, dan kelengkapan file.

### C. Membangun & Merender Paket Latihan (Blender 5.3 + FFmpeg)
```powershell
$bl = 'C:/Program Files/Blender Foundation/Blender 5.3/blender.exe'
$flags = @('-b','--factory-startup','--disable-autoexec','--python-exit-code','1')

# Contoh: bangun ulang, check, render QA/penuh, dan ekspor MP4 gerak kucing
& $bl @flags characters/popo/bluey-motion/Popo_Bluey_Expressive.blend -P tools/halo_cats/build_physical.py -- --cats --build
& $bl @flags characters/popo/gerak-kucing/Popo_Kucing.blend -P tools/halo_cats/build_physical.py -- --cats --check
& $bl @flags characters/popo/gerak-kucing/Popo_Kucing.blend -P tools/halo_cats/build_physical.py -- --cats --gpu   # hapus --gpu bila CPU-only
& ./tools/halo_cats/export_physical.ps1 -Cats -Ffmpeg 'ffmpeg'

# Rebuild 10 kucing Halo expressive GLB (mempertahankan Popo utuh)
& $bl @flags -P tools/halo_cats/build_all_expressive.py

# Rebuild Naoki v2 pastel 192f GLB
& $bl @flags -P tools/halo_cats/build_naoki_2d.py
```

### D. Verifikasi Wajib Sebelum Commit
```powershell
# 1. Tes Python untuk studi gerak & latihan fisik/kucing
python -m unittest discover -s test -p "test_*.py"

# 2. Tes Node untuk Popo speech/expression & Three.js 3D-to-2D stage (11 kucing + Naoki + Bingo)
node --test --test-name-pattern="Popo|three_2d_stage" test/engine.test.mjs

# 3. TypeScript lint & production Vite build
npm run lint
npm run build
```

---

## 4. Catatan Penting & Known Issues
- **12 kegagalan pre-existing pada `npm test` penuh:** folder `characters/bluey/` sudah dipindahkan ke `characters/non-cats/bluey/` di workspace lokal, sehingga 12 subtest lama yang mengacu langsung ke `characters/bluey/character.json` gagal `ENOENT`. Jangan menganggap kegagalan tersebut akibat perubahan animasi Popo/3D-to-2D; gunakan filter `--test-name-pattern="Popo|three_2d_stage"` atau perbaiki referensi path Bluey hanya jika diminta khusus.
- **Jangan commit file sementara:** hindari meng-commit `*.blend1`, `*_backup.blend`, `__pycache__/`, dan folder `out/`.
- **Aturan skill:** setiap kali menambah rangkaian latihan baru (Gelombang 1–4), perbarui juga `.agents/skills/character-creation/references/animasi-popo.md` dan `SKILL.md` agar agen berikutnya selalu punya referensi terbaru.
