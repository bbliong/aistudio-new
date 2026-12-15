# Popo · Gerak lari, akrobatik, putaran, dan merangkak (Gelombang 1)

[Buka pemutar](index.html) · [Putar video 38,5 detik](Popo_Lari.mp4) · [Buka rig dan 18 Action Blender](Popo_Lari.blend) · [Lihat 108 pose](Pose.png)

![Ringkasan 18 latihan gerak Popo Gelombang 1](Ringkas.png)

Paket Gelombang 1 ini menghimpun **18 latihan prioritas tertinggi** dari katalog 71 latihan gerak (7 lokomosi, 5 lompatan/akrobatik, 4 putaran/pivot, dan 2 transisi merangkak 2 kaki ↔ 4 kaki). Setiap Action dimulai pada frame 1 di ruang rig `ARM_Popo`, disusun berurutan pada NLA track (total 924 frame pada 24 fps) dengan kamera khusus per aksi melalui timeline marker. Video pratinjau `Popo_Lari.mp4` dirender pada resolusi QA 42% (404×302, Cycles OPTIX T4) tanpa trek audio.

## Daftar 18 Action (Frame 1–924)

| # | Kelompok | Frame | Action | Klip | Gerak yang diamati |
| --- | --- | --- | --- | --- | --- |
| 1 | Lokomosi | 1–48 | `AN_Popo_run_chase` | `#07` | Lari samping ke kanan dikejar bola yoga yang mendekat; tatapan mendahului tolehan kepala ke belakang. |
| 2 | Lokomosi | 49–120 | `AN_Popo_stairs_hesitate` | `#08` | Menuruni 3 anak tangga kayu dengan target `IK_Foot` per pijakan, berhenti ragu di undakan tengah, lalu lanjut turun. |
| 3 | Lokomosi | 121–184 | `AN_Popo_delayed_chase` | `#23` | Ido berangkat lebih dahulu; Popo mengamati, merendah antisipasi, lalu menolak menyusul dengan langkah cepat. |
| 4 | Lokomosi | 185–236 | `AN_Popo_run_to_cam` | `#38` | Lari langsung ke arah kamera melewati tepi layar sambil menyisipkan kedipan di tengah fase langkah. |
| 5 | Lokomosi | 237–288 | `AN_Popo_hallway_duo` | `#54` | Popo dan Ido berlari berdampingan dalam satu lorong dengan fase kaki berbeda dan jarak siluet terjaga. |
| 6 | Lokomosi | 289–340 | `AN_Popo_run_front_read` | `#55` | Fase lari dari tampak depan lurus; tinggi telapak bebas terbaca terhadap bayangan dengan ayunan lengan berlawanan. |
| 7 | Lokomosi | 341–384 | `AN_Popo_start_sprint` | `#59` | Kontras diam → kedip → dorongan pendek dengan dada mendahului pinggul menuju lari cepat. |
| 8 | Akrobatik | 385–428 | `AN_Popo_spin_star` | `#13` | Putar cepat melewati profil/belakang/depan, merendah mengumpulkan tenaga, lalu melompat membuka pose bintang dan mendarat. |
| 9 | Akrobatik | 429–472 | `AN_Popo_side_dodge` | `#54` | Berlari, merapat, lalu melompat diagonal ke samping menghindari bola yoga bergulir dengan pendaratan teredam. |
| 10 | Akrobatik | 473–520 | `AN_Popo_bed_glide` | `#63` | Tolakan meluncur datar ke kasur empuk, kasur tertekan saat kontak, lalu kepala naik saat kasur memantul pulih. |
| 11 | Akrobatik | 521–560 | `AN_Popo_air_float` | `#64` | Kamera sudut bawah menengadah; Popo masuk dari bawah dengan lengan terbuka lebar dan ekor mengikuti di udara. |
| 12 | Akrobatik | 561–596 | `AN_Popo_prone_land` | `#64` | Perlambatan mendarat tengkurap di atas kasur dengan telapak menumpu dan kepala tetap terangkat di atas alas. |
| 13 | Putaran | 597–660 | `AN_Popo_kick_pivot` | `#14` | Menendang sambil berganti kaki poros setiap seperempat putaran (depan → profil → tiga perempat → belakang → depan). |
| 14 | Putaran | 661–700 | `AN_Popo_spin_brake` | `#16` | Putar cepat berulang melalui punggung/profil/depan lalu membuka kedua lengan lebar untuk mengerem dan menahan pose. |
| 15 | Putaran | 701–744 | `AN_Popo_back_to_side` | `#19` | Dimulai tampak belakang, sapuan ekor ke sisi bebas, menahan kaki poros saat dada berputar lewat profil ke langkah samping. |
| 16 | Putaran | 745–808 | `AN_Popo_high_arm_sway` | `#24` | Pinggul bergeser kanan-kiri di antara telapak tertanam, tulang belakang mengompensasi, kepalan tetap tinggi dekat bahu. |
| 17 | Merangkak | 809–876 | `AN_Popo_walk_to_crawl` | `#09` | Berjalan mendekati bangku taman, menurunkan `Hips` sebelum kepala mencapai tepi bangku, telinga merunduk masuk kolong. |
| 18 | Merangkak | 877–924 | `AN_Popo_crawl_to_stand` | `#20` | Merangkak keluar dari bawah bangku, memindahkan beban ke kaki saat dada lolos tepi bangku, jongkok, lalu berdiri mendongak. |

## Membuat ulang & memeriksa

Jalankan dari root repositori menggunakan Blender 5.3. Opsi `--locomotion` memilih paket Gelombang 1:

```bash
blender -b --factory-startup --disable-autoexec --python-exit-code 1 \
  characters/popo/bluey-motion/Popo_Bluey_Expressive.blend \
  -P tools/halo_cats/build_physical.py -- --locomotion --build

blender -b --factory-startup --disable-autoexec --python-exit-code 1 \
  characters/popo/gerak-lari/Popo_Lari.blend \
  -P tools/halo_cats/build_physical.py -- --locomotion --check
```

[Koreografi](../../../tools/halo_cats/locomotion_actions.py) · [Properti panggung](../../../tools/halo_cats/physical_props.py) · [Peta waktu & frame QA](gerak.json).
