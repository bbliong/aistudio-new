# Popo · Interaksi dua/tiga karakter & gendong lanjutan (Gelombang 3)

[Buka pemutar](index.html) · [Putar video 35,8 detik](Popo_Interaksi.mp4) · [Buka rig dan 14 Action Blender](Popo_Interaksi.blend) · [Lihat 84 pose](Pose.png)

![Ringkasan 14 latihan gerak Popo Gelombang 3](Ringkas.png)

Paket Gelombang 3 ini menghimpun **14 latihan lengkap kelompok Angkat & Gendong Lanjutan serta Interaksi Sosial & Reaksi Bersama** dari katalog 71 latihan gerak (4 Angkat & Gendong + 10 Interaksi Dua/Tiga Karakter). Setiap Action dimulai pada frame 1 di ruang rig `ARM_Popo` bersama salinan rig partner sekunder (`ARM_Ido`, `ARM_Bobol`, `ARM_Belang` tanpa mengubah paket aslinya), disusun berurutan pada NLA track (total 860 frame pada 24 fps) dengan kamera khusus per aksi melalui timeline marker. Semua tekstur sudah ter-pack ke dalam `Popo_Interaksi.blend`. Video pratinjau `Popo_Interaksi.mp4` dirender pada resolusi QA 42% (404×302, Cycles OPTIX T4) tanpa trek audio.

## Daftar 14 Action (Frame 1–860)

| # | Kelompok | Frame | Action | Klip | Partner & Properti | Gerak yang diamati |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Angkat & Gendong | 1–64 | `AN_Popo_carry_to_prone` | `#03` | Ido (0,48) · bola yoga | Dari gendongan tegak dekat dada Popo, memutar sumbu badan anak secara halus dengan dua tangan IK di sisi dada hingga tengkurap mendatar di atas bola yoga. |
| 2 | Angkat & Gendong | 65–128 | `AN_Popo_swing_child` | `#04` | Ido (0,48) · bola yoga | Menopang anak tegak, membaringkan di atas bola, mengayun dengan lengan terulur, menarik siku rapat ke rusuk mendekatkan anak, lalu merendah bersama. |
| 3 | Angkat & Gendong | 129–188 | `AN_Popo_lift_from_ball` | `#04` | Ido (0,48) · bola yoga | Dari tengkurap rendah di atas bola, badan anak memanjang, Popo mengangkat bahu anak lebih dahulu sambil menjaga satu telapak menopang bawah dada hingga dekat wajah, lalu memutar turun mengikuti lengkung bola. |
| 4 | Angkat & Gendong | 189–236 | `AN_Popo_chair_to_hug` | `#64` | Ido (0,48) · kursi | Popo berputar ke arah anak yang duduk di kursi, merendah di samping dudukan, melingkarkan kedua tangan ke badan anak, lalu mengangkat anak ke pelukan dekat dada sebelum potongan melayang. |
| 5 | Interaksi | 237–300 | `AN_Popo_eye_level_talk` | `#21` | Ido (0,76) · karpet | Popo mempertahankan tinggi pinggul rendah sejajar mata anak, mengalihkan tatapan (`Gaze`) ke atas lalu kembali ke anak, dan memberi ruang bagi tangan anak yang terangkat di antara wajah. |
| 6 | Interaksi | 301–364 | `AN_Popo_wait_left_behind` | `#32` | Belang (1,16) · karpet | Pinggul Popo tetap di tempat saat Belang dewasa berjalan menjauh hingga keluar bidang kamera; tatapan dan kepala Popo mengikuti arah pergi lalu bertahan setelah Belang hilang. |
| 7 | Interaksi | 365–428 | `AN_Popo_laugh_together` | `#35` | Bobol (0,92) · karpet | Tawa bersahutan tidak serentak: saat Popo memejam tertawa dengan bahu naik, Bobol membuka mata menatap Popo; lalu bergantian Bobol tertawa sementara Popo menoleh menatapnya. |
| 8 | Interaksi | 429–500 | `AN_Popo_kneel_touch_shoulder` | `#36` | Ido (0,68) · karpet | Popo menurunkan pinggul terlebih dahulu sebelum meraih, mengunci telapak kiri di bahu anak, mendekatkan wajah hangat, lalu mengangkat tangan bebas kanan untuk menjelaskan sebelum menurunkannya kembali. |
| 9 | Interaksi | 501–572 | `AN_Popo_head_pat_receive` | `#39` | Belang (1,28) · karpet | Popo membuka tangan, menundukkan mata, lalu mengalihkan tatapan lebih dulu ke Belang di kiri saat telapak Belang turun lembut tepat di antara kedua telinga Popo tanpa menekan telinga. |
| 10 | Interaksi | 573–624 | `AN_Popo_door_peek_turns` | `#42` | Ido (0,62) · kusen & daun pintu | Lintasan daun pintu berengsel terpisah dari gerak kepala: Popo mengintip lebih dulu sambil membuka lengan kanan menyisakan ruang di bawahnya agar wajah Ido menyusul terlihat jelas. |
| 11 | Interaksi | 625–688 | `AN_Popo_palms_respond` | `#50` | Bobol (0,92) · karpet | Popo dan Bobol mengarahkan tatapan ke titik pertemuan tangan, memperlambat pendekatan kedua telapak secara lembut tanpa benturan keras, lalu memisahkan lengan dengan siku lebih dahulu. |
| 12 | Interaksi | 689–748 | `AN_Popo_let_runner_pass` | `#58` | Ido (0,78) · bola yoga | Popo menahan tinggi pinggul stabil saat Ido berlari melintas di depan bola, menarik lengan ke sisi badan, lalu menyelesaikan penutupan dan kelopak setengah setelah badan tenang. |
| 13 | Interaksi | 749–804 | `AN_Popo_hug_two_stairs` | `#61` | Ido (0,62), Bobol (0,62) · tangga | Di atas undakan tangga, Popo menoleh ke kedua anak, membuka siku sebelum merapat, mengunci masing-masing tangan ke bahu luar Ido dan Bobol, lalu melunakkan dada dan kepala tanpa benturan. |
| 14 | Interaksi | 805–860 | `AN_Popo_join_group_huddle` | `#62` | Bobol (0,90), Ido (0,78) · karpet | Popo berjalan masuk ke sisi kosong kelompok, menghentikan dan mengunci kedua kaki sebelum meraih, lalu merangkul bahu dan mendekatkan dada tanpa menggeser anggota kelompok lain. |

## Membuat ulang & memeriksa

Jalankan dari root repositori menggunakan Blender 5.3. Opsi `--interaction` memilih paket Gelombang 3:

```bash
blender -b --factory-startup --disable-autoexec --python-exit-code 1 \
  characters/popo/bluey-motion/Popo_Bluey_Expressive.blend \
  -P tools/halo_cats/build_physical.py -- --interaction --build

blender -b --factory-startup --disable-autoexec --python-exit-code 1 \
  characters/popo/gerak-interaksi/Popo_Interaksi.blend \
  -P tools/halo_cats/build_physical.py -- --interaction --check
```

[Koreografi](../../../tools/halo_cats/interaction_actions.py) · [Properti panggung](../../../tools/halo_cats/physical_props.py) · [Peta waktu & frame QA](gerak.json).
