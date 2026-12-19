# Handoff Showcase Karakter — untuk AI lain

Dokumen ini paket lengkap memakai model karakter 2D/3D proyek aistudio-new (keluarga kucing Halo + Naoki).
Semua file bisa diunduh langsung dari URL publik di bawah. Showcase hidupnya: https://studio.bbliong.io/
Repo: github.com/bbliong/aistudio-new, branch `feature/shorts-pipeline`.

## 1. Karakter (12 produksi)

Daftar ini mengikuti [katalog Studio](https://studio.bbliong.io/engine/showcase_catalog.js?v=fingerRig1) dan metadata kedua mode, diperiksa 19 Desember 2026. Saat dibuka biasa, [Studio](https://studio.bbliong.io/) memilih Popo. Kolom Blender menunjukkan `blendPath` di repo. Browser memuat GLB yang ditunjuk oleh `metaUrl` (Gerakan Live) atau `danceMetaUrl` (Dance 192f).

| Karakter | Skala | Master Blender | Gerakan Live | Dance 192f |
|---|---:|---|---|---|
| Popo | 0.70 | [Popo.blend](../characters/popo/Popo.blend) | [popo_showcase.glb](https://studio.bbliong.io/shared/characters/popo/popo_showcase.glb) | [popo_2d.glb](https://studio.bbliong.io/shared/characters/popo/popo_2d.glb) |
| Cupi | 0.96 | [Cupi.blend](../characters/cupi/Cupi.blend) | [cupi_showcase.glb](https://studio.bbliong.io/shared/characters/cupi/cupi_showcase.glb) | [cupi_2d.glb](https://studio.bbliong.io/shared/characters/cupi/cupi_2d.glb) |
| Bambang | 1.18 | [Bambang.blend](../characters/bambang/Bambang.blend) | [bambang_showcase.glb](https://studio.bbliong.io/shared/characters/bambang/bambang_showcase.glb) | [bambang_2d.glb](https://studio.bbliong.io/shared/characters/bambang/bambang_2d.glb) |
| Belang | 0.98 | [Belang.blend](../characters/belang/Belang.blend) | [belang_showcase.glb](https://studio.bbliong.io/shared/characters/belang/belang_showcase.glb) | [belang_2d.glb](https://studio.bbliong.io/shared/characters/belang/belang_2d.glb) |
| Bobol | 0.72 | [Bobol.blend](../characters/bobol/Bobol.blend) | [bobol_showcase.glb](https://studio.bbliong.io/shared/characters/bobol/bobol_showcase.glb) | [bobol_2d.glb](https://studio.bbliong.io/shared/characters/bobol/bobol_2d.glb) |
| Ido | 0.70 | [Ido.blend](../characters/ido/Ido.blend) | [ido_showcase.glb](https://studio.bbliong.io/shared/characters/ido/ido_showcase.glb) | [ido_2d.glb](https://studio.bbliong.io/shared/characters/ido/ido_2d.glb) |
| Ireng | 1.00 | [Ireng.blend](../characters/ireng/Ireng.blend) | [ireng_showcase.glb](https://studio.bbliong.io/shared/characters/ireng/ireng_showcase.glb) | [ireng_2d.glb](https://studio.bbliong.io/shared/characters/ireng/ireng_2d.glb) |
| Taytay | 0.70 | [Pobi.blend](../characters/pobi/Pobi.blend) | [pobi_showcase.glb](https://studio.bbliong.io/shared/characters/pobi/pobi_showcase.glb) | [pobi_2d.glb](https://studio.bbliong.io/shared/characters/pobi/pobi_2d.glb) |
| Pobo | 0.70 | [Pobo.blend](../characters/pobo/Pobo.blend) | [pobo_showcase.glb](https://studio.bbliong.io/shared/characters/pobo/pobo_showcase.glb) | [pobo_2d.glb](https://studio.bbliong.io/shared/characters/pobo/pobo_2d.glb) |
| Poncat | 0.70 | [Poncat.blend](../characters/poncat/Poncat.blend) | [poncat_showcase.glb](https://studio.bbliong.io/shared/characters/poncat/poncat_showcase.glb) | [poncat_2d.glb](https://studio.bbliong.io/shared/characters/poncat/poncat_2d.glb) |
| Pontu | 0.70 | [Pontu.blend](../characters/pontu/Pontu.blend) | [pontu_showcase.glb](https://studio.bbliong.io/shared/characters/pontu/pontu_showcase.glb) | [pontu_2d.glb](https://studio.bbliong.io/shared/characters/pontu/pontu_2d.glb) |
| Naoki | 0.68 | [Naoki.blend](../characters/naoki/Naoki.blend) | [naoki_final.glb](https://studio.bbliong.io/shared/characters/naoki/naoki_final.glb) | [naoki_final.glb](https://studio.bbliong.io/shared/characters/naoki/naoki_final.glb) |

**Ido.** [Exporter Halo](../tools/halo_cats/export_showcase_assets.py) membuka `blender/characters/ido/Ido.blend` untuk membuat aset showcase. Master berisi `ARM_Ido` dengan 54 tulang dan 71 Action. Browser memuat [metadata showcase](https://studio.bbliong.io/shared/characters/ido/ido_showcase_meta.json) untuk rig 54 tulang dan [metadata Dance](https://studio.bbliong.io/shared/characters/ido/ido_2d_meta.json) untuk rig 38 tulang. Kedua GLB yang dimuat di situs sama persis dengan salinan lokal saat diperiksa. Taytay memakai ID folder `pobi`.

[Varian Meshy Ido](../characters/ido/meshy/README.md) memakai dua rig terpisah dan tersedia melalui pratinjau lokal. Kedua mode produksi di tabel tetap memakai model Halo.

Karakter sprite-only (belum ada GLB/rig, hanya sprite PNG di repo `shared/characters/<nama>/sprites/`):
babi, cimpuis, gemas, kukka, maung. Jangan asumsikan mereka bisa memakai katalog 71 aksi.

## 2. Isi GLB kucing Halo — PENTING: animasi terpisah

GLB `*_showcase.glb` tiap kucing berisi **mesh + rig + morph saja, TANPA klip animasi** (0 animation di dalam file).
Semua gerakannya ada di satu file animasi bersama:

- Klip: https://studio.bbliong.io/shared/animations/halo_clips_all.glb (2,8 MB, 76 klip = 71 aksi + 5 ekspresi ekstrem)
- Manifest: https://studio.bbliong.io/shared/animations/halo_clips_manifest.json (daftar klip, durasi, kebutuhan properti/partner)

Jadi untuk memutar gerakan: load GLB karakter + load `halo_clips_all.glb`, lalu retarget/pakai AnimationClip-nya
ke skeleton karakter (nama tulang identik di semua kucing, jadi clip bisa dipakai lintas karakter).
Di Blender: append Action dari file klip; di Three.js: `AnimationMixer` di root karakter dengan clip dari file klip
(track mengikat berdasarkan nama node/tulang).

Isi tiap GLB kucing (contoh Popo, 749K, Draco-compressed `KHR_draco_mesh_compression` — loader wajib mendukung Draco):
- 52 mesh, 17 material, 3 tekstur gambar tertanam
- Rig 54 tulang: 38 tulang badan + 16 tulang jari `FingerThumb/Index/Middle/Pinky1/2.L/R` (rollout rig jari v2 tangan chubby megar, lihat bagian 7–8)
- Morph mulut 20 shape (viseme + ekspresi, lihat bagian Ekspresi)
- Morph jari lama 4 shape per lengan (`Kepal`, `Buka`, `Tunjuk`, `Genggam`) dipertahankan namanya tetapi tidak lagi membentuk tangan; pose tangan kini lewat tulang jari + mesh `SM_Tangan.L/R` chubby megar + `SM_GarisTelapak.L/R`
- Morph mata per sisi: `Squint.L/R`, `Lid.L/R`, `Blink.L/R`
- Telapak tangan baru sudah dibake ke mesh (`"pawBaked": true` di meta), garis lekukan jari digambar shader engine kami dengan tingkat tinta `sedang` (lebih tipis/muda dari perbaikan awal yang dinilai terlalu tegas; level di `rig-gambar/engine/finger_ink.js`, QA bisa membandingkan via `?jari=tegas|sedang|lembut`)
- Meta JSON per karakter memuat: skala, fps 24, `mouthShapes`, `handShapes`, warna kelopak, parameter NPR
  (lensa kamera, stepped fps, ketebalan outline), dan `outlineTexture`

## 3. Naoki

[Metadata Naoki](https://studio.bbliong.io/shared/characters/naoki/naoki_2d_flat_meta.json) menunjuk ke satu berkas `naoki_final.glb` untuk kedua mode. [Skrip penggabung](../tools/naoki/merge_naoki_final.py) menyatukan badan Meshy, animasi, tangan dan partner Ido. Untuk menguji Naoki seperti di Studio, gunakan GLB gabungan itu.

## 4. Katalog 71 aksi (berlaku semua kucing + Naoki)

Sumber: `halo_clips_manifest.json`, fps 24, baked step 2 (gerakan stepped 12fps di atas 24fps — gaya kartun).
Klip bertanda "butuh" memerlukan properti/partner agar terbaca benar; sisanya solo bersih.

| # | Action | Judul | Pack | Panjang | Kebutuhan |
|---|---|---|---|---|---|
| 1 | `AN_Popo_47_point` | Menunjuk dengan jari dan arah pandang | studi-gerak | 28f / 1.167 dtk | solo bersih |
| 2 | `AN_Popo_44_rub` | Mengusap telapak tangan | studi-gerak | 32f / 1.333 dtk | solo bersih |
| 3 | `AN_Popo_12_kicks` | Tendangan kecil bergantian | studi-gerak | 22f / 0.917 dtk | solo bersih |
| 4 | `AN_Popo_25_glance` | Melirik cepat ke samping | studi-gerak | 21f / 0.875 dtk | solo bersih |
| 5 | `AN_Popo_06_sway` | Mengayun badan santai | studi-gerak | 39f / 1.625 dtk | solo bersih |
| 6 | `AN_Popo_46_soften` | Melembutkan gestur dan tatapan | studi-gerak | 41f / 1.708 dtk | solo bersih |
| 7 | `AN_Popo_43_explain` | Menjelaskan dengan kedua tangan | studi-gerak | 115f / 4.792 dtk | solo bersih |
| 8 | `AN_Popo_49_present` | Menawarkan atau mempersembahkan | studi-gerak | 108f / 4.5 dtk | solo bersih |
| 9 | `AN_Popo_leap` | Lompat dan mendarat | gerak-fisik | 48f / 2.0 dtk | solo bersih |
| 10 | `AN_Popo_pickup` | Ambil bintang | gerak-fisik | 66f / 2.75 dtk | butuh Bintang / benda kecil lantai |
| 11 | `AN_Popo_catch` | Tangkap dan bawa bola | gerak-fisik | 76f / 3.167 dtk | butuh Bola |
| 12 | `AN_Popo_chair` | Naik dan turun kursi | gerak-fisik | 80f / 3.333 dtk | butuh Kursi |
| 13 | `AN_Popo_cradle` | Angkat, gendong dan turunkan | gerak-fisik | 104f / 4.333 dtk | butuh Partner kucing kecil (pola Popo memakai Ido skala 0,417) |
| 14 | `AN_Popo_feline` | Empat kaki, duduk dan rebah | gerak-fisik | 144f / 6.0 dtk | solo bersih |
| 15 | `AN_Popo_wake` | Terbangun dan mencari suara | gerak-kucing | 68f / 2.833 dtk | solo bersih |
| 16 | `AN_Popo_stretch` | Menggeliat dan menguap | gerak-kucing | 68f / 2.833 dtk | solo bersih |
| 17 | `AN_Popo_wash` | Membersihkan wajah | gerak-kucing | 86f / 3.583 dtk | solo bersih |
| 18 | `AN_Popo_pounce` | Mengintai dan menerkam bola | gerak-kucing | 90f / 3.75 dtk | butuh Bola mini |
| 19 | `AN_Popo_run_chase` | Lari samping dikejar bola | gerak-lari | 48f / 2.0 dtk | butuh Bola pengejar |
| 20 | `AN_Popo_stairs_hesitate` | Menuruni tangga lalu ragu | gerak-lari | 72f / 3.0 dtk | butuh Tangga |
| 21 | `AN_Popo_delayed_chase` | Berangkat disusul setelah jeda | gerak-lari | 64f / 2.667 dtk | butuh Partner pelari pengejar (pola Popo memakai Ido) |
| 22 | `AN_Popo_run_to_cam` | Lari ke kamera melewati tepi | gerak-lari | 52f / 2.167 dtk | solo bersih |
| 23 | `AN_Popo_hallway_duo` | Dua pelari dalam satu lorong | gerak-lari | 52f / 2.167 dtk | butuh Partner pelari lorong (pola Popo memakai Ido) |
| 24 | `AN_Popo_run_front_read` | Membaca fase lari dari depan | gerak-lari | 52f / 2.167 dtk | solo bersih |
| 25 | `AN_Popo_start_sprint` | Bersiap lalu menyusul dari diam | gerak-lari | 44f / 1.833 dtk | solo bersih |
| 26 | `AN_Popo_spin_star` | Berputar lalu buka pose bintang | gerak-lari | 44f / 1.833 dtk | solo bersih |
| 27 | `AN_Popo_side_dodge` | Melompat menyamping hindari bola | gerak-lari | 44f / 1.833 dtk | butuh Bola melintas |
| 28 | `AN_Popo_bed_glide` | Luncuran dan mendarat di kasur | gerak-lari | 48f / 2.0 dtk | butuh Kasur |
| 29 | `AN_Popo_air_float` | Melayang dari sudut bawah | gerak-lari | 40f / 1.667 dtk | solo bersih |
| 30 | `AN_Popo_prone_land` | Tengkurap setelah melayang | gerak-lari | 36f / 1.5 dtk | butuh Kasur |
| 31 | `AN_Popo_kick_pivot` | Menendang sambil berpindah poros | gerak-lari | 64f / 2.667 dtk | solo bersih |
| 32 | `AN_Popo_spin_brake` | Putar berulang lalu rem lengan | gerak-lari | 40f / 1.667 dtk | solo bersih |
| 33 | `AN_Popo_back_to_side` | Langkah dari belakang ke samping | gerak-lari | 44f / 1.833 dtk | solo bersih |
| 34 | `AN_Popo_high_arm_sway` | Berayun dengan tangan tetap tinggi | gerak-lari | 64f / 2.667 dtk | solo bersih |
| 35 | `AN_Popo_walk_to_crawl` | Dari jalan ke merangkak kolong | gerak-lari | 68f / 2.833 dtk | butuh Meja / kolong rendah |
| 36 | `AN_Popo_crawl_to_stand` | Keluar kolong dan bangun jongkok | gerak-lari | 48f / 2.0 dtk | butuh Meja / kolong rendah |
| 37 | `AN_Popo_ball_stand` | Berdiri dari bola menggelinding | gerak-benda | 48f / 2.0 dtk | butuh Bola yoga |
| 38 | `AN_Popo_table_peek` | Jongkok belakang meja lalu muncul | gerak-benda | 88f / 3.667 dtk | butuh Meja |
| 39 | `AN_Popo_ball_balance` | Menjaga keseimbangan di atas bola | gerak-benda | 60f / 2.5 dtk | butuh Bola yoga |
| 40 | `AN_Popo_chair_ride` | Duduk di kursi bergerak | gerak-benda | 48f / 2.0 dtk | butuh Kursi bergerak |
| 41 | `AN_Popo_cheek_talk` | Berbicara dengan pipi menempel | gerak-benda | 72f / 3.0 dtk | butuh Meja / tumpuan pipi |
| 42 | `AN_Popo_low_rise_cross` | Bangkit dari rendah lalu melintas | gerak-benda | 48f / 2.0 dtk | butuh Meja / kolong rendah |
| 43 | `AN_Popo_ball_bounce_duo` | Pantulan bersama di atas bola | gerak-benda | 48f / 2.0 dtk | butuh Bola yoga |
| 44 | `AN_Popo_ball_push` | Mendorong dan melepas bola | gerak-benda | 40f / 1.667 dtk | butuh Bola yoga |
| 45 | `AN_Popo_ball_stairs` | Bola turun tangga dan memantul | gerak-benda | 84f / 3.5 dtk | butuh Tangga + bola |
| 46 | `AN_Popo_ball_peek` | Mengintip berulang di atas bola | gerak-benda | 52f / 2.167 dtk | butuh Bola yoga |
| 47 | `AN_Popo_table_hold_talk` | Menahan benda di meja sambil bicara | gerak-benda | 52f / 2.167 dtk | butuh Meja + benda kecil |
| 48 | `AN_Popo_book_release` | Dari memegang bacaan ke tangan bebas | gerak-benda | 64f / 2.667 dtk | butuh Buku bacaan |
| 49 | `AN_Popo_push_chair_board` | Mendorong kursi sambil bawa papan | gerak-benda | 108f / 4.5 dtk | butuh Kursi + papan |
| 50 | `AN_Popo_carry_to_prone` | Dari gendongan tegak ke tengkurap | gerak-interaksi | 64f / 2.667 dtk | butuh Bola yoga, Partner kucing kecil digendong (Ido 0,48) |
| 51 | `AN_Popo_swing_child` | Mengayun anak dengan dua tangan | gerak-interaksi | 64f / 2.667 dtk | butuh Bola yoga, Partner kucing kecil diayun (Ido 0,48) |
| 52 | `AN_Popo_lift_from_ball` | Angkat dari bola lalu baringkan lagi | gerak-interaksi | 60f / 2.5 dtk | butuh Bola yoga, Partner kucing kecil diangkat dari bola (Ido 0,48) |
| 53 | `AN_Popo_chair_to_hug` | Dari kursi ke pelukan sebelum layang | gerak-interaksi | 48f / 2.0 dtk | butuh Kursi, Partner kucing kecil dipeluk (Ido 0,48) |
| 54 | `AN_Popo_eye_level_talk` | Menemani anak sejajar mata | gerak-interaksi | 64f / 2.667 dtk | butuh Partner anak sejajar mata (Ido 0,76) |
| 55 | `AN_Popo_wait_left_behind` | Menunggu saat ditinggal | gerak-interaksi | 64f / 2.667 dtk | butuh Partner dewasa berjalan pergi (Belang 1,16) |
| 56 | `AN_Popo_laugh_together` | Tertawa bersahutan | gerak-interaksi | 64f / 2.667 dtk | butuh Partner tertawa bersahutan (Bobol 0,92) |
| 57 | `AN_Popo_kneel_touch_shoulder` | Berlutut dan menyentuh bahu anak | gerak-interaksi | 72f / 3.0 dtk | butuh Partner anak disentuh bahunya (Ido 0,68) |
| 58 | `AN_Popo_head_pat_receive` | Menerima sentuhan di kepala | gerak-interaksi | 72f / 3.0 dtk | butuh Partner dewasa menepuk kepala (Belang 1,32) |
| 59 | `AN_Popo_door_peek_turns` | Mengintip dari pintu bergiliran | gerak-interaksi | 52f / 2.167 dtk | butuh Kusen & daun pintu berengsel, Partner mengintip bergiliran (Ido 0,62) |
| 60 | `AN_Popo_palms_respond` | Menanggapi teman dengan dua telapak | gerak-interaksi | 64f / 2.667 dtk | butuh Partner lawan bicara (Bobol 0,92) |
| 61 | `AN_Popo_let_runner_pass` | Membiarkan pelari lewat lalu diam | gerak-interaksi | 60f / 2.5 dtk | butuh Bola yoga, Partner pelari melintas (Ido 0,78) |
| 62 | `AN_Popo_hug_two_stairs` | Merangkul dua anak di tangga | gerak-interaksi | 56f / 2.333 dtk | butuh Tangga, Dua partner anak di tangga (Ido 0,62 + Bobol 0,62) |
| 63 | `AN_Popo_join_group_huddle` | Masuk ke kelompok dan merapat | gerak-interaksi | 56f / 2.333 dtk | butuh Dua partner kelompok (Bobol 0,90 + Ido 0,78) |
| 64 | `AN_Popo_prone_follow_ball` | Mata mengikuti bola saat badan rebah | gerak-akting | 56f / 2.333 dtk | butuh Bola + karpet |
| 65 | `AN_Popo_hold_doubt_gaze` | Menahan tatapan ketika ragu | gerak-akting | 60f / 2.5 dtk | solo bersih |
| 66 | `AN_Popo_explain_to_hip` | Menjelaskan lalu bertolak pinggang | gerak-akting | 80f / 3.333 dtk | solo bersih |
| 67 | `AN_Popo_balustrade_turn` | Menoleh di balik pagar tangga | gerak-akting | 72f / 3.0 dtk | butuh Pagar tangga (balustrade) |
| 68 | `AN_Popo_focus_art_and_person` | Berganti fokus antara gambar dan orang | gerak-akting | 72f / 3.0 dtk | butuh Meja gambar (drawing_sheet), Partner lawan bicara di meja gambar (Bobol 0,94) |
| 69 | `AN_Popo_plead_hands_cheek` | Memohon sambil menempelkan tangan pipi | gerak-akting | 68f / 2.833 dtk | solo bersih |
| 70 | `AN_Popo_redirect_invite_lr` | Mengalihkan ajakan dari kiri ke kanan | gerak-akting | 76f / 3.167 dtk | butuh Dua partner di kiri & kanan (Ido 0,78 + Bobol 0,86) |
| 71 | `AN_Popo_seated_answer` | Menjawab sambil tetap duduk | gerak-akting | 72f / 3.0 dtk | butuh Kasur (mattress) |

Pack: studi-gerak 8, gerak-fisik 6, gerak-lari 18, gerak-benda 13, gerak-interaksi 14, gerak-akting 8, gerak-kucing 4.

## 5. Ekspresi ekstrem (5)

Masing-masing 54 frame / 2,25 dtk, struktur Sebelum (f1–14) → Puncak (f15–38) → Pulih (f39–54):
`EX_laugh` tertawa lepas, `EX_cry` menangis, `EX_angry` marah, `EX_fear` takut, `EX_shy` malu.
Di file klip kucing dan tertanam di GLB Naoki showcase/flat.

## 6. Ekspresi wajah & viseme (morph mulut, 20 shape)

Urutan persis di GLB: `Jaw Mid`, `Jaw Open`, `Mouth A`, `Mouth I`, `Mouth U`, `Mouth E`, `Mouth O`,
`Mouth MBP`, `Mouth FV`, `Mouth SZ`, `Mouth L`, `Mouth TD`, `Smile`, `Grin`, `Laugh`, `Frown`,
`Quiver`, `Snarl`, `Smirk.L`, `Smirk.R`.

- Viseme lip-sync: A/I/U/E/O + MBP (bibir rapat), FV (gigi-bibir), SZ, L, TD; rahang `Jaw Mid`/`Jaw Open` dicampur seperlunya.
- Ekspresi: Smile, Grin, Laugh, Frown, Quiver (bibir bergetar), Snarl, Smirk kiri/kanan.
- Nilai morph 0–1, boleh dicampur (mis. Smile 0,6 + Mouth A 0,5). Set lewat `morphTargetInfluences`.
- Mata kucing: `Blink.L/R`, `Lid.L/R`, `Squint.L/R`. Naoki showcase juga punya morph alis
  (`Angry`/`Worry`/`Happy`), kelopak (`SmileLid`/`Blink`/`Squint`/`Profile`), pupil
  (`LookLeft/Right/Up/Down`), `Flush` (blush), `Tears` (air mata).

## 7. Rig jari (rollout v2, tangan chubby megar)

Kucing Halo + master Naoki.blend: tulang per jari `FingerThumb/Index/Middle/Pinky1/2.L/R`
(4 jari x 2 ruas x 2 tangan, child `Hand.L/R`), mesh tangan kapsul chubby `SM_Tangan.L/R`
terbuka megar di pose netral. Konvensi Blender: `rotation_euler.x` negatif = menekuk
(kucing; Naoki.blend positif), `rotation_euler.z` = menyebar (tanda mengikuti sisi).
Preset siap pakai di `rig-gambar/engine/finger_rig.js`: Santai, Terbuka, Melambai,
Menunjuk, Mengepal, Menggenggam + slider tekuk per jari di showcase. Klip 71 aksi lama
tidak menganimasikan tulang jari, jadi tanpa pose jari tangan tampil terbuka megar.
Morph lama `Kepal/Buka/Tunjuk/Genggam` di `Lengan.L/R` tinggal nama/driver.
Naoki showcase (donor tangan live): morph per mesh jari `Tangan jari0..3.L/R`
(jari0=ibu jari) digerakkan sendiri-sendiri oleh engine yang sama.

## 8. Rig

### Kucing Halo — 54 tulang (38 badan + 16 jari)
`Root, Hips, Spine, Chest, Head, Brow.L, Brow.R, Ear.L, EarTip.L, Ear.R, EarTip.R, Gaze,
Shoulder.L, UpperArm.L, Forearm.L, Hand.L, Shoulder.R, UpperArm.R, Forearm.R, Hand.R,
Tail.01, Tail.02, Tail.03, Tail.04, Thigh.L, Shin.L, Foot.L, Thigh.R, Shin.R, Foot.R,
IK_Foot.L, IK_Foot.R, IK_Hand.L, IK_Hand.R, Pole_Elbow.L, Pole_Elbow.R, Pole_Knee.L, Pole_Knee.R`

### Naoki — 31 tulang showcase / 47 tulang master Naoki.blend (31 + 16 jari)
`Root, Hips, Spine, Chest, Neck, Head, Brow.L, Brow.R, Gaze,
Shoulder.L, UpperArm.L, Forearm.L, Hand.L, Shoulder.R, UpperArm.R, Forearm.R, Hand.R,
Thigh.L, Shin.L, Foot.L, Thigh.R, Shin.R, Foot.R,
IK_Foot.L, IK_Foot.R, IK_Hand.L, IK_Hand.R, Pole_Elbow.L, Pole_Elbow.R, Pole_Knee.L, Pole_Knee.R`

Catatan rig:
- Tulang IK/Pole adalah target kontrol dari Blender; animasi hasil bake sudah final — putar apa adanya,
  jangan jalankan solver IK sendiri di atasnya.
- `Gaze` menggerakkan arah pandang; di klip katalog gaze sudah teranimasi mendahului kepala.
- Skala kanon per karakter ada di tabel (Popo 0,70, Bambang 1,18, Naoki 0,68, dst) — terapkan sebagai
  skala root agar proporsi antar-karakter benar. Klip partner di manifest menyebut skala partner yang dipakai.
- Tiap Action mulai frame lokal 1; durasi di manifest dalam frame @24fps.

## 9. Cara pakai di Three.js (pola engine kami)

Engine acuan: `rig-gambar/engine/three_2d_stage.js` + katalog `rig-gambar/engine/showcase_catalog.js`
di repo. Inti polanya:

```js
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";

const draco = new DRACOLoader();
draco.setDecoderPath("https://www.gstatic.com/draco/versioned/decoders/1.5.7/");
const loader = new GLTFLoader();
loader.setDRACOLoader(draco); // wajib: GLB kucing terkompresi Draco

const cat = await loader.loadAsync("https://studio.bbliong.io/shared/characters/popo/popo_showcase.glb");
const clips = await loader.loadAsync("https://studio.bbliong.io/shared/animations/halo_clips_all.glb");
cat.scene.scale.setScalar(0.70); // skala kanon Popo

const mixer = new THREE.AnimationMixer(cat.scene);
const clip = clips.animations.find(a => a.name === "AN_Popo_49_present");
mixer.clipAction(clip).play();
// di loop render: mixer.update(deltaDetik);

// morph mulut/jari: cari mesh bermorph, set influence berdasarkan nama
cat.scene.traverse(o => {
  if (!o.isMesh || !o.morphTargetDictionary) return;
  const d = o.morphTargetDictionary;
  if ("Smile" in d) o.morphTargetInfluences[d["Smile"]] = 0.8;
  if ("Buka" in d) o.morphTargetInfluences[d["Buka"]] = 1.0;
});
```

Untuk Naoki showcase, animasi sudah tertanam: `naoki.animations` langsung dipakai, tanpa file klip terpisah.

Rendering gaya 2D (yang membuat model terlihat flat seperti kartun, bukan 3D mengkilap):
- Material unlit/flat, tanpa lampu realistis; warna dari tekstur/material GLB apa adanya.
- Outline cokelat digambar pass mask screen-space di engine kami (ID per bagian mesh + tekstur outline
  dari meta `outlineTexture`); ketebalan default showcase 1,5. Tanpa pass ini model tetap tampil,
  hanya tanpa garis tepi kartun.
- Stepped 12fps: tahan pose tiap 2 frame @24fps untuk rasa animasi tangan (meta `npr.steppedFps`).
  Default showcase: 12fps mati, outline 1,5.
- Kamera lensa dan parameter NPR lain ada di meta JSON tiap karakter.

## 10. Batasan & jangan diasumsikan

- GLB `*_showcase.glb` kucing tidak berisi animasi — tanpa `halo_clips_all.glb` mereka diam. Sebaliknya file klip tidak berisi mesh karakter.
- `naoki_meshy.glb` tidak berisi animasi/morph; jangan berharap lip-sync/ekspresi darinya tanpa memasang dari file showcase.
- 5 karakter sprite-only (babi, cimpuis, gemas, kukka, maung) belum punya rig/GLB.
- Klip berkebutuhan properti/partner (bola, kursi, tangga, kasur, partner) akan terlihat menggantung tanpa pasangannya.
- Alis naik-miring independen dan mata melebar/pupil mengecil belum ada shape key-nya di kucing.
- Gunakan `*_2d.glb` kucing untuk Dance 192f dan `*_showcase.glb` untuk katalog gerakan.
- Karakter orisinal proyek ini; jangan dicampur aset/karakter berhak cipta pihak lain.

## 11. Varian Meshy Terpadu (`ido-meshy.html?char=...`) — 11 Kucing Halo

Halaman penampil Meshy kini digabung menjadi satu halaman terpadu [`rig-gambar/ido-meshy.html`](../../rig-gambar/ido-meshy.html) dengan tombol pemilih seluruh **11 kucing Halo** (semua karakter lineup kecuali Naoki) serta tautan langsung dari [`showcase-karakter.html`](../../rig-gambar/showcase-karakter.html) (`?char=<id>`):

- **Ido** (`ido_meshy_2/4.glb`, `blender/characters/ido/meshy/Ido_Meshy.blend`) — 26 tulang per model, 741 klip retargeted, skala `0.70`, betina (`Lash` + `Blush`).
- **Popo** (`popo_meshy_2/4.glb`, `blender/characters/popo/meshy/Popo_Meshy.blend`) — 26 tulang, 741 klip, skala `0.70`, betina, bulu dada krem zig-zag & ekor mengembang.
- **Cupi** (`cupi_meshy_2/4.glb`, `blender/characters/cupi/meshy/Cupi_Meshy.blend`) — 26 tulang, 741 klip, skala `0.96`, betina, putih bersih dengan mata heterokromia (`#9AD2F5` + `#0B090B`) & ekor mengembang.
- **Bambang** (`bambang_meshy_2.glb`, `blender/characters/bambang/meshy/Bambang_Meshy.blend`) — 26 tulang (khusus 2 kaki, tombol `Keduanya`/`Empat kaki` dinonaktifkan otomatis di viewer), 741 klip, skala `1.18`, jantan, kalung cokelat tua + lonceng merah.
- **Belang** (`belang_meshy_2/4.glb`, `blender/characters/belang/meshy/Belang_Meshy.blend`) — 26 tulang, 741 klip, skala `0.98`, betina, pola calico tiga warna.
- **Bobol** (`bobol_meshy_2/4.glb`, `blender/characters/bobol/meshy/Bobol_Meshy.blend`) — 26 tulang, 741 klip, skala `0.72`, betina, tabby loreng oranye dengan ujung ekor putih.
- **Ireng** (`ireng_meshy_2/4.glb`, `blender/characters/ireng/meshy/Ireng_Meshy.blend`) — 26 tulang, 741 klip, skala `1.00`, jantan, hitam dengan ring mata hangat terbaca.
- **Taytay (`pobi`)** (`pobi_meshy_2/4.glb`, `blender/characters/pobi/meshy/Pobi_Meshy.blend`) — 26 tulang, 741 klip, skala `0.70`, jantan, abu-cokelat dengan bercak pipi & tubuh krem.
- **Pobo** (`pobo_meshy_2/4.glb`, `blender/characters/pobo/meshy/Pobo_Meshy.blend`) — 26 tulang, 741 klip, skala `0.70`, jantan, cokelat-abu tua kembar Taytay.
- **Poncat** (`poncat_meshy_2/4.glb`, `blender/characters/poncat/meshy/Poncat_Meshy.blend`) — 26 tulang, 741 klip, skala `0.70`, jantan, telinga kanan arang & ekor mengembang arang.
- **Pontu** (`pontu_meshy_2/4.glb`, `blender/characters/pontu/meshy/Pontu_Meshy.blend`) — 26 tulang, 741 klip, skala `0.70`, betina, kedua telinga simetris arang, bulu mata lentik & ekor mengembang arang.
