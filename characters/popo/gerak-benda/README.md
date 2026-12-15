# Popo · Tumpuan, furnitur, dan interaksi benda (Gelombang 2)

[Buka pemutar](index.html) · [Putar video 33,8 detik](Popo_Benda.mp4) · [Buka rig dan 13 Action Blender](Popo_Benda.blend) · [Lihat 78 pose](Pose.png)

![Ringkasan 13 latihan gerak Popo Gelombang 2](Ringkas.png)

Paket Gelombang 2 ini menghimpun **13 latihan lengkap kelompok Tumpuan & Benda** dari katalog 71 latihan gerak (6 Tumpuan & Keseimbangan + 7 Interaksi Benda, termasuk `#44` Benda *Menahan benda di meja sambil berbicara* hasil audit katalog `latihan.json`). Setiap Action dimulai pada frame 1 di ruang rig `ARM_Popo`, disusun berurutan pada NLA track (total 812 frame pada 24 fps) dengan kamera khusus per aksi melalui timeline marker. Semua tekstur sudah ter-pack ke dalam `Popo_Benda.blend`. Video pratinjau `Popo_Benda.mp4` dirender pada resolusi QA 42% (404×302, Cycles OPTIX T4) tanpa trek audio.

## Daftar 13 Action (Frame 1–812)

| # | Kelompok | Frame | Action | Klip | Gerak yang diamati |
| --- | --- | --- | --- | --- | --- |
| 1 | Tumpuan | 1–48 | `AN_Popo_ball_stand` | `#01` | Duduk membelakangi kamera di atas bola yoga, membuka lengan, berputar lewat profil, memindahkan berat ke telapak, lalu berdiri saat bola menggelinding bebas ke belakang. |
| 2 | Tumpuan | 49–136 | `AN_Popo_table_peek` | `#02` | Berjongkok di belakang meja kabinet hingga hanya ujung telinga tersisa lalu hilang penuh, sebelum telinga, mata, dan senyum muncul kembali. |
| 3 | Tumpuan | 137–196 | `AN_Popo_ball_balance` | `#26` | Menjaga keseimbangan duduk di atas bola yoga dari tampak tiga perempat belakang; lengan terbuka melawan kemiringan dada dan ekor mengarah ke bawah lalu menyamping. |
| 4 | Tumpuan | 197–244 | `AN_Popo_chair_ride` | `#29` | Duduk di kursi kayu bergerak dari kiri ke kanan, tertawa dengan lengan di samping, meredam inersia saat berhenti, lalu merapatkan siku sebelum kedua telapak bertemu. |
| 5 | Tumpuan | 245–316 | `AN_Popo_cheek_talk` | `#31` | Berbaring tengkurap di atas kasur dengan pipi kanan menempel sebagai poros tetap sambil menggerakkan rahang, alis, tatapan, dan telinga saat berbicara. |
| 6 | Tumpuan | 317–364 | `AN_Popo_low_rise_cross` | `#53` | Memejamkan mata dari posisi jongkok rendah di samping bantal, memindahkan dada ke atas kaki, bangkit tegak, lalu melangkah melintas ke kanan. |
| 7 | Benda | 365–412 | `AN_Popo_ball_bounce_duo` | `#03` | Tengkurap mendatar di atas bola yoga memantul bersama: bola tertekan (squash) saat tumbukan dan terangkat jelas dari bayangan lantai saat puncak pantulan. |
| 8 | Benda | 413–452 | `AN_Popo_ball_push` | `#27` | Kedua telapak terkunci di permukaan belakang bola saat mendorong maju, lalu melepas kontak saat bola menggelinding bebas dengan lengan bertahan di posisi tindak lanjut. |
| 9 | Benda | 453–536 | `AN_Popo_ball_stairs` | `#28` | Bola bergulir menuruni 3 undakan tangga dengan squash di tiap tumbukan, memantul tinggi di lantai, melintas di balik sofa, lalu terlihat lagi sambil diikuti tatapan Popo. |
| 10 | Benda | 537–588 | `AN_Popo_ball_peek` | `#40` | Mengintip berulang di balik bola yoga besar dengan kedua telapak bertumpu tetap di tepi atas bola saat tubuh naik-turun bergantian antara hanya mata dan wajah penuh. |
| 11 | Benda | 589–640 | `AN_Popo_table_hold_talk` | `#44` | Tangan kanan menahan benda hijau di atas meja kerja via IK sementara dada berputar bebas dan tangan kiri berganti-ganti mengepal dan membuka saat berbicara. |
| 12 | Benda | 641–704 | `AN_Popo_book_release` | `#48` | Memegang buku bacaan terbuka dengan kedua tangan, meletakkannya rata di atas nakas kayu, membuka jari setelah kontak, lalu merentangkan kedua lengan bebas. |
| 13 | Benda | 705–812 | `AN_Popo_push_chair_board` | `#57` | Berjalan mendorong sandaran kursi dengan tangan kiri sambil membawa papan gambar di tangan kanan, berhenti, melipat siku kanan sebelum menurunkan papan, lalu condong ke depan. |

## Membuat ulang & memeriksa

Jalankan dari root repositori menggunakan Blender 5.3. Opsi `--props` memilih paket Gelombang 2:

```bash
blender -b --factory-startup --disable-autoexec --python-exit-code 1 \
  characters/popo/bluey-motion/Popo_Bluey_Expressive.blend \
  -P tools/halo_cats/build_physical.py -- --props --build

blender -b --factory-startup --disable-autoexec --python-exit-code 1 \
  characters/popo/gerak-benda/Popo_Benda.blend \
  -P tools/halo_cats/build_physical.py -- --props --check
```

[Koreografi](../../../tools/halo_cats/prop_actions.py) · [Properti panggung](../../../tools/halo_cats/physical_props.py) · [Peta waktu & frame QA](gerak.json).
