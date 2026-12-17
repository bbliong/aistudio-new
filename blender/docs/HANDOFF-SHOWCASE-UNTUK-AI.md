# Handoff Showcase Karakter — untuk AI lain

Dokumen ini paket lengkap memakai model karakter 2D/3D proyek aistudio-new (keluarga kucing Halo + Naoki).
Semua file bisa diunduh langsung dari URL publik di bawah. Showcase hidupnya: https://studio.bbliong.io/
Repo: github.com/bbliong/aistudio-new, branch `feature/shorts-pipeline`.

## 1. Karakter (12 produksi)

11 kucing Halo berbagi rig dan katalog gerak yang sama; bedanya mesh, tekstur, dan skala kanon.
Naoki manusia kecil (hoodie biru-kuning, popok) dengan rig manusia sendiri.

| Karakter | Deskripsi | Skala kanon | GLB showcase | Meta JSON |
|---|---|---|---|---|
| Popo | Kucing Putih Mungil · Utama | 0.70 | [popo_showcase.glb](https://studio.bbliong.io/shared/characters/popo/popo_showcase.glb) (749K) | [popo_showcase_meta.json](https://studio.bbliong.io/shared/characters/popo/popo_showcase_meta.json) |
| Cupi | Putih Medium · Heterokromia (mata kiri biru muda, kanan putih) | 0.96 | [cupi_showcase.glb](https://studio.bbliong.io/shared/characters/cupi/cupi_showcase.glb) (816K) | [cupi_showcase_meta.json](https://studio.bbliong.io/shared/characters/cupi/cupi_showcase_meta.json) |
| Bambang | Oranye Besar · Lonceng Merah | 1.18 | [bambang_showcase.glb](https://studio.bbliong.io/shared/characters/bambang/bambang_showcase.glb) (829K) | [bambang_showcase_meta.json](https://studio.bbliong.io/shared/characters/bambang/bambang_showcase_meta.json) |
| Belang | Calico Tiga Warna · Ibu | 0.98 | [belang_showcase.glb](https://studio.bbliong.io/shared/characters/belang/belang_showcase.glb) (754K) | [belang_showcase_meta.json](https://studio.bbliong.io/shared/characters/belang/belang_showcase_meta.json) |
| Bobol | Loreng Oranye Mungil | 0.72 | [bobol_showcase.glb](https://studio.bbliong.io/shared/characters/bobol/bobol_showcase.glb) (770K) | [bobol_showcase_meta.json](https://studio.bbliong.io/shared/characters/bobol/bobol_showcase_meta.json) |
| Ido | Hitam Belang Mungil | 0.70 | [ido_showcase.glb](https://studio.bbliong.io/shared/characters/ido/ido_showcase.glb) (679K) | [ido_showcase_meta.json](https://studio.bbliong.io/shared/characters/ido/ido_showcase_meta.json) |
| Ireng | Hitam Medium · Jantan | 1.00 | [ireng_showcase.glb](https://studio.bbliong.io/shared/characters/ireng/ireng_showcase.glb) (670K) | [ireng_showcase_meta.json](https://studio.bbliong.io/shared/characters/ireng/ireng_showcase_meta.json) |
| Taytay (id/path lama: pobi) | Kembar Kecil · Abu-Cokelat | 0.70 | [pobi_showcase.glb](https://studio.bbliong.io/shared/characters/pobi/pobi_showcase.glb) (672K) | [pobi_showcase_meta.json](https://studio.bbliong.io/shared/characters/pobi/pobi_showcase_meta.json) |
| Pobo | Kembar Kecil · Cokelat Hangat | 0.70 | [pobo_showcase.glb](https://studio.bbliong.io/shared/characters/pobo/pobo_showcase.glb) (659K) | [pobo_showcase_meta.json](https://studio.bbliong.io/shared/characters/pobo/pobo_showcase_meta.json) |
| Poncat | Putih-Krem · Jantan | 0.70 | [poncat_showcase.glb](https://studio.bbliong.io/shared/characters/poncat/poncat_showcase.glb) (726K) | [poncat_showcase_meta.json](https://studio.bbliong.io/shared/characters/poncat/poncat_showcase_meta.json) |
| Pontu | Putih-Krem · Betina | 0.70 | [pontu_showcase.glb](https://studio.bbliong.io/shared/characters/pontu/pontu_showcase.glb) (751K) | [pontu_showcase_meta.json](https://studio.bbliong.io/shared/characters/pontu/pontu_showcase_meta.json) |
| Naoki | Hoodie Biru-Kuning · rig manusia 31 tulang | 0.68 | lihat bagian Naoki di bawah | [naoki_2d_flat_meta.json](https://studio.bbliong.io/shared/characters/naoki/naoki_2d_flat_meta.json) |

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

## 3. Naoki — tiga file, beda peran

| File | URL | Ukuran | Isi |
|---|---|---|---|
| naoki_meshy.glb | https://studio.bbliong.io/shared/characters/naoki/naoki_meshy.glb | 13 MB | Model visual terbaru buatan pemilik (Meshy): 1 mesh bertekstur, rig 31 tulang, TANPA animasi, TANPA morph |
| naoki_showcase.glb | https://studio.bbliong.io/shared/characters/naoki/naoki_showcase.glb | 3,1 MB | Model flat dengan 77 animasi tertanam (71 aksi + 5 ekstrem + dance `AN_Naoki_Expressive_192f`), morph mulut 20, morph jari 4, morph alis/mata/blush/air mata |
| naoki_2d_flat.glb | https://studio.bbliong.io/shared/characters/naoki/naoki_2d_flat.glb | 2,6 MB | Versi flat 2D sebelumnya (r10): 78 animasi tertanam, morph mulut 22 (20 + `Tertawa` + `Tatapan tajam`), Draco |

Di showcase hidup, tampilan Naoki = mesh `naoki_meshy.glb` yang digerakkan rig/animasi dari `naoki_showcase.glb`
(engine `rig-gambar/engine/naoki_meshy.js` memasang acting-nya). Untuk AI lain yang mau simpel:
pakai `naoki_showcase.glb` saja (semua tertanam); pakai `naoki_meshy.glb` hanya bila sanggup memasang ulang
animasi/morph dari file showcase ke mesh-nya. Skala kanon Naoki 0,68.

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

- GLB kucing tidak berisi animasi — tanpa `halo_clips_all.glb` mereka diam. Sebaliknya file klip tidak berisi mesh karakter.
- `naoki_meshy.glb` tidak berisi animasi/morph; jangan berharap lip-sync/ekspresi darinya tanpa memasang dari file showcase.
- 5 karakter sprite-only (babi, cimpuis, gemas, kukka, maung) belum punya rig/GLB.
- Klip berkebutuhan properti/partner (bola, kursi, tangga, kasur, partner) akan terlihat menggantung tanpa pasangannya.
- Alis naik-miring independen dan mata melebar/pupil mengecil belum ada shape key-nya di kucing.
- File `*_2d.glb` di folder yang sama adalah versi lama pra-katalog; jangan dipakai, pakai `*_showcase.glb`.
- Karakter orisinal proyek ini; jangan dicampur aset/karakter berhak cipta pihak lain.
