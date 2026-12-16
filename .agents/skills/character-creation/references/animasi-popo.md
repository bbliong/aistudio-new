# Membuat ulang animasi dan studi gerak Popo

Semua perintah dijalankan dari root repositori dengan Blender 5.3, Python, Node.js, dan FFmpeg. Simpan salinan file `.blend` terlebih dahulu bila ada suntingan manual sebelum menjalankan perintah `--build`.

```powershell
$bl = 'C:/Program Files/Blender Foundation/Blender 5.3/blender.exe'
$flags = @('-b','--factory-startup','--disable-autoexec','--python-exit-code','1')
```

## Ringkasan 9 paket animasi Popo

| Paket | Folder hasil | Sumber rig | Generator utama | Rentang |
| --- | --- | --- | --- | --- |
| Tari ekspresif Bluey | `blender/characters/popo/bluey-motion/` | `blender/characters/popo/halo-mata-hitam/Popo_Halo.blend` | `blender/tools/halo_cats/bluey_popo_motion.py`, `popo_dance.py`, `popo_paws.py`, `render_bluey_popo.py` | 1–192 (8 dtk) |
| Studi gerak 8 klip | `blender/characters/popo/studi-gerak/` | `blender/characters/popo/bluey-motion/Popo_Bluey_Expressive.blend` | `blender/tools/halo_cats/build_studies.py`, `study_actions.py`, `blender/tools/studi_gerak.py` | 1–406 (17 dtk) |
| Popo bicara & emosi | `blender/characters/popo/bicara/` | `blender/characters/popo/studi-gerak/Popo_Studi.blend` | `blender/tools/halo_cats/build_popo_speech.py`, `package_speech.mjs`, `rig-gambar/engine/halo_mouth.js`, `popo_face_rig.js`, `popo_expression.js` | 406f + audio |
| Gerak fisik (6 latihan) | `blender/characters/popo/gerak-fisik/` | `blender/characters/popo/bluey-motion/Popo_Bluey_Expressive.blend` | `blender/tools/halo_cats/build_physical.py`, `physical_actions.py`, `physical_props.py`, `export_physical.ps1` | 1–518 (21,6 dtk) |
| Gerak alami kucing (4 latihan) | `blender/characters/popo/gerak-kucing/` | `blender/characters/popo/bluey-motion/Popo_Bluey_Expressive.blend` | `blender/tools/halo_cats/build_physical.py --cats`, `cat_actions.py`, `export_physical.ps1 -Cats` | 1–312 (13 dtk) |
| Gerak lari Gelombang 1 (18 latihan) | `blender/characters/popo/gerak-lari/` | `blender/characters/popo/bluey-motion/Popo_Bluey_Expressive.blend` | `blender/tools/halo_cats/build_physical.py --locomotion`, `locomotion_actions.py`, `physical_props.py`, `export_physical.ps1 -Locomotion` | 1–924 (38,5 dtk) |
| Gerak benda Gelombang 2 (13 latihan) | `blender/characters/popo/gerak-benda/` | `blender/characters/popo/bluey-motion/Popo_Bluey_Expressive.blend` | `blender/tools/halo_cats/build_physical.py --props`, `prop_actions.py`, `physical_props.py`, `export_physical.ps1 -Props` | 1–812 (33,8 dtk) |
| Gerak interaksi Gelombang 3 (14 latihan) | `blender/characters/popo/gerak-interaksi/` | `blender/characters/popo/bluey-motion/Popo_Bluey_Expressive.blend` | `blender/tools/halo_cats/build_physical.py --interaction`, `interaction_actions.py`, `physical_props.py`, `export_physical.ps1 -Interaction` | 1–860 (35,8 dtk) |
| Gerak akting Gelombang 4 (8 latihan) | `blender/characters/popo/gerak-akting/` | `blender/characters/popo/bluey-motion/Popo_Bluey_Expressive.blend` | `blender/tools/halo_cats/build_physical.py --acting`, `acting_actions.py`, `physical_props.py`, `export_physical.ps1 -Acting` | 1–556 (23,2 dtk) |

## 1. Tari ekspresif Bluey (`bluey-motion/`)

Salin dulu empat tekstur (`Body.png`, `Body_Outline.png`, `Popo_Eye.png`, `eye_outline.png`) dari `blender/characters/popo/halo-mata-hitam/` ke folder tujuan bila membuat folder baru. Gunakan `--block` sebelum path tujuan untuk pose bertahap.

```powershell
& $bl @flags blender/characters/popo/halo-mata-hitam/Popo_Halo.blend -P blender/tools/halo_cats/bluey_popo_motion.py -- blender/characters/popo/bluey-motion/Popo_Bluey_Expressive.blend
& $bl @flags blender/characters/popo/bluey-motion/Popo_Bluey_Expressive.blend -P blender/tools/halo_cats/render_bluey_popo.py -- --check out/bluey_popo
```

Ganti `--check` dengan `--movie` untuk merender 192 frame penuh (24 fps), atau hilangkan opsi tersebut untuk lembar 36 pose. Detail kontrol tangan (`Tunjuk`, `Kepal`, `Buka`, `Genggam`) dan `Kelopak Senyum` ada di [README bluey-motion](../../../../blender/characters/popo/bluey-motion/README.md).

## 2. Studi gerak 8 klip (`studi-gerak/`)

Membuat `Popo_Studi.blend` (406 frame) dan `studi.json` dari `Popo_Bluey_Expressive.blend`. Tambahkan `--check` setelah `--` untuk pemeriksaan rig saja atau `--qa` untuk 40 sampel kecil.

```powershell
$script = 'blender/tools/halo_cats/build_studies.py'
$out = 'blender/characters/popo/studi-gerak'
& $bl @flags blender/characters/popo/bluey-motion/Popo_Bluey_Expressive.blend -P $script -- --build
& $bl @flags "$out/Popo_Studi.blend" -P $script --
$length = (Get-Content "$out/studi.json" -Raw | ConvertFrom-Json).studies[-1].end
ffmpeg -y -framerate 24 -start_number 1 -i out/gerak65/render/full/popo_%03d.png -frames:v $length -c:v libx264 -crf 15 -g 1 -pix_fmt yuv420p -movflags +faststart -an "$out/Popo_Studi.mp4"
python blender/tools/studi_gerak.py --cek --html
```

## 3. Popo bicara dan emosi (`bicara/`)

Membangun `Popo_Bicara.blend`, `popo_bicara.glb`, dan `popo_bicara.json` dari `Popo_Studi.blend`, lalu membungkus pemutar offline ke `out/mulut/Popo_Bicara.html`.

```powershell
& $bl @flags -P blender/tools/halo_cats/build_popo_speech.py
node blender/tools/halo_cats/package_speech.mjs
```

Kontrol manual di Blender: atur `ARM_Popo` → `Head` → `Mulut Manual = 1`, lalu ubah shape keys pada `SM_Rongga mulut`. Untuk integrasi Three.js (`rig-gambar/engine/halo_mouth.js`, `rig-gambar/engine/popo_face_rig.js`, `rig-gambar/engine/popo_expression.js`), lihat [README bicara](../../../../blender/characters/popo/bicara/README.md).

## 4. Gerak fisik 6 latihan (`gerak-fisik/`)

Meliputi lompat (1–48), mengambil bintang (49–114), menangkap bola (115–190), naik-turun kursi (191–270), menggendong Ido (271–374), dan rangkaian empat kaki/duduk/rebah `AN_Popo_feline` (375–518).

```powershell
$script = 'blender/tools/halo_cats/build_physical.py'
$file = 'blender/characters/popo/gerak-fisik/Popo_Fisik.blend'
& $bl @flags blender/characters/popo/bluey-motion/Popo_Bluey_Expressive.blend -P $script -- --build
& $bl @flags $file -P $script -- --check
& $bl @flags $file -P $script -- --gpu
& ./blender/tools/halo_cats/export_physical.ps1 -Ffmpeg 'ffmpeg'
```

Ganti `--gpu` dengan `--qa` untuk 36 frame uji, atau hilangkan `--gpu` bila merender lewat CPU.

## 5. Gerak alami kucing 4 latihan (`gerak-kucing/`)

Meliputi bangun (`AN_Popo_wake`, 1–68), menggeliat & menguap (`AN_Popo_stretch`, 69–136), membersihkan pipi (`AN_Popo_wash`, 137–222), dan menerkam bola (`AN_Popo_pounce`, 223–312).

```powershell
$script = 'blender/tools/halo_cats/build_physical.py'
$file = 'blender/characters/popo/gerak-kucing/Popo_Kucing.blend'
& $bl @flags blender/characters/popo/bluey-motion/Popo_Bluey_Expressive.blend -P $script -- --cats --build
& $bl @flags $file -P $script -- --cats --check
& $bl @flags $file -P $script -- --cats --gpu
& ./blender/tools/halo_cats/export_physical.ps1 -Cats -Ffmpeg 'ffmpeg'
```

Ganti `--gpu` dengan `--qa` untuk 24 frame pilihan. Koreografi tersimpan di `blender/tools/halo_cats/cat_actions.py`.

## 6. Gerak lari, akrobatik, putaran, & merangkak Gelombang 1 (`gerak-lari/`)

Meliputi 18 latihan Gelombang 1 (924 frame, 38,5 dtk pada 24 fps): 7 lokomosi (`AN_Popo_run_chase` #07, `AN_Popo_stairs_hesitate` #08, `AN_Popo_delayed_chase` #23, `AN_Popo_run_to_cam` #38, `AN_Popo_hallway_duo` #54, `AN_Popo_run_front_read` #55, `AN_Popo_start_sprint` #59), 5 akrobatik (`AN_Popo_spin_star` #13, `AN_Popo_side_dodge` #54, `AN_Popo_bed_glide` #63, `AN_Popo_air_float` #64, `AN_Popo_prone_land` #64), 4 putaran/pivot (`AN_Popo_kick_pivot` #14, `AN_Popo_spin_brake` #16, `AN_Popo_back_to_side` #19, `AN_Popo_high_arm_sway` #24), dan 2 transisi merangkak 2 kaki ↔ 4 kaki (`AN_Popo_walk_to_crawl` #09, `AN_Popo_crawl_to_stand` #20).

```powershell
$script = 'blender/tools/halo_cats/build_physical.py'
$file = 'blender/characters/popo/gerak-lari/Popo_Lari.blend'
& $bl @flags blender/characters/popo/bluey-motion/Popo_Bluey_Expressive.blend -P $script -- --locomotion --build
& $bl @flags $file -P $script -- --locomotion --check
& $bl @flags $file -P $script -- --locomotion --qa --gpu
& ./blender/tools/halo_cats/export_physical.ps1 -Locomotion -Ffmpeg 'ffmpeg'
```

Koreografi tersimpan di `blender/tools/halo_cats/locomotion_actions.py` dengan properti tambahan (`stairs`, `mattress`, `bench`) di `blender/tools/halo_cats/physical_props.py` serta partner rig `ARM_Ido` untuk `#23` dan `#54`. Lembar QA 108 pose (`Pose.png`), ringkasan 18 aksi (`Ringkas.png`), dan pratinjau `Popo_Lari.mp4` dapat dirender via GPU lokal atau Colab T4 OPTIX (42%, 8 samples).

## 7. Tumpuan, furnitur, & interaksi benda Gelombang 2 (`gerak-benda/`)

Meliputi 13 latihan Gelombang 2 hasil audit katalog `latihan.json` (812 frame, 33,8 dtk pada 24 fps): 6 tumpuan & keseimbangan (`AN_Popo_ball_stand` #01, `AN_Popo_table_peek` #02, `AN_Popo_ball_balance` #26, `AN_Popo_chair_ride` #29, `AN_Popo_cheek_talk` #31, `AN_Popo_low_rise_cross` #53) dan 7 interaksi benda (`AN_Popo_ball_bounce_duo` #03, `AN_Popo_ball_push` #27, `AN_Popo_ball_stairs` #28, `AN_Popo_ball_peek` #40, `AN_Popo_table_hold_talk` #44 Benda, `AN_Popo_book_release` #48, `AN_Popo_push_chair_board` #57).

```powershell
$script = 'blender/tools/halo_cats/build_physical.py'
$file = 'blender/characters/popo/gerak-benda/Popo_Benda.blend'
& $bl @flags blender/characters/popo/bluey-motion/Popo_Bluey_Expressive.blend -P $script -- --props --build
& $bl @flags $file -P $script -- --props --check
& $bl @flags $file -P $script -- --props --qa --gpu
& ./blender/tools/halo_cats/export_physical.ps1 -Props -Ffmpeg 'ffmpeg'
```

Koreografi tersimpan di `blender/tools/halo_cats/prop_actions.py` dengan properti tambahan (`counter`, `work_table`, `cushion`, `stairs_sofa`, `side_stool`, `book`, `board`) di `blender/tools/halo_cats/physical_props.py`. Lembar QA 78 pose (`Pose.png`), ringkasan 13 aksi (`Ringkas.png`), dan pratinjau `Popo_Benda.mp4` dirender via GPU lokal atau Colab T4 OPTIX (42%, 8 samples).

## 8. Interaksi dua/tiga karakter & gendong lanjutan Gelombang 3 (`gerak-interaksi/`)

Meliputi 14 latihan Gelombang 3 hasil audit katalog `latihan.json` (860 frame, 35,8 dtk pada 24 fps): 4 angkat & gendong (`AN_Popo_carry_to_prone` #03, `AN_Popo_swing_child` #04, `AN_Popo_lift_from_ball` #04, `AN_Popo_chair_to_hug` #64) dan 10 interaksi sosial 2/3 karakter (`AN_Popo_eye_level_talk` #21, `AN_Popo_wait_left_behind` #32, `AN_Popo_laugh_together` #35, `AN_Popo_kneel_touch_shoulder` #36, `AN_Popo_head_pat_receive` #39, `AN_Popo_door_peek_turns` #42, `AN_Popo_palms_respond` #50, `AN_Popo_let_runner_pass` #58, `AN_Popo_hug_two_stairs` #61, `AN_Popo_join_group_huddle` #62).

```powershell
$script = 'blender/tools/halo_cats/build_physical.py'
$file = 'blender/characters/popo/gerak-interaksi/Popo_Interaksi.blend'
& $bl @flags blender/characters/popo/bluey-motion/Popo_Bluey_Expressive.blend -P $script -- --interaction --build
& $bl @flags $file -P $script -- --interaction --check
& $bl @flags $file -P $script -- --interaction --qa --gpu
& ./blender/tools/halo_cats/export_physical.ps1 -Interaction -Ffmpeg 'ffmpeg'
```

Koreografi tersimpan di `blender/tools/halo_cats/interaction_actions.py` dengan salinan rig partner `ARM_Ido`, `ARM_Bobol`, dan `ARM_Belang` (tanpa mengubah file sumbernya) serta properti tambahan (`rug`, `doorframe`, `door_leaf`) di `blender/tools/halo_cats/physical_props.py`. Lembar QA 84 pose (`Pose.png`), ringkasan 14 aksi (`Ringkas.png`), dan pratinjau `Popo_Interaksi.mp4` (404×302, 24 fps) dirender via GPU lokal atau Colab T4 OPTIX.

## 9. Akting halus, fokus pandang, & dialog Gelombang 4 (`gerak-akting/`)

Meliputi 8 latihan terakhir Gelombang 4 yang menuntaskan katalog 71/71 `latihan.json` (556 frame, 23,2 dtk pada 24 fps): `AN_Popo_prone_follow_ball` (#10), `AN_Popo_hold_doubt_gaze` (#11), `AN_Popo_explain_to_hip` (#22), `AN_Popo_balustrade_turn` (#30), `AN_Popo_focus_art_and_person` (#33), `AN_Popo_plead_hands_cheek` (#41), `AN_Popo_redirect_invite_lr` (#51), dan `AN_Popo_seated_answer` (#65).

```powershell
$script = 'blender/tools/halo_cats/build_physical.py'
$file = 'blender/characters/popo/gerak-akting/Popo_Akting.blend'
& $bl @flags blender/characters/popo/bluey-motion/Popo_Bluey_Expressive.blend -P $script -- --acting --build
& $bl @flags $file -P $script -- --acting --check
& $bl @flags $file -P $script -- --acting --qa --gpu
& ./blender/tools/halo_cats/export_physical.ps1 -Acting -Ffmpeg 'ffmpeg'
```

Koreografi tersimpan di `blender/tools/halo_cats/acting_actions.py` dengan salinan rig partner `ARM_Ido` dan `ARM_Bobol` (tanpa mengubah file sumbernya) serta properti tambahan (`balustrade`, `drawing_sheet`) di `blender/tools/halo_cats/physical_props.py`. Lembar QA 48 pose (`Pose.png`), ringkasan 8 aksi (`Ringkas.png`), dan pratinjau `Popo_Akting.mp4` (404×302, 24 fps) dirender via GPU lokal atau Colab T4 OPTIX.

## Verifikasi otomatis

Jalankan setelah mengubah katalog gerak, skrip latihan, atau modul ekspresi/bicara Popo:

```powershell
python -m unittest discover -s test -p "test_*.py"
node --test --test-name-pattern="Popo" test/engine.test.mjs
```
