# Popo · Akting halus, fokus pandang, & dialog (Gelombang 4)

[Buka pemutar](index.html) · [Putar video 23,2 detik](Popo_Akting.mp4) · [Buka rig dan 8 Action Blender](Popo_Akting.blend) · [Lihat 48 pose](Pose.png)

![Ringkasan 8 latihan gerak Popo Gelombang 4](Ringkas.png)

Paket Gelombang 4 ini melengkapi **8 latihan terakhir kelompok Akting Halus, Fokus Pandang, & Dialog** dari katalog 71 latihan gerak (total katalog kini **71/71 — 100% selesai**). Setiap Action dimulai pada frame 1 di ruang rig `ARM_Popo` bersama salinan rig partner sekunder (`ARM_Ido`, `ARM_Bobol` pada latihan yang membutuhkan lawan bicara, tanpa mengubah paket aslinya), disusun berurutan pada NLA track (total 556 frame pada 24 fps) dengan kamera khusus per aksi melalui timeline marker. Semua tekstur sudah ter-pack ke dalam `Popo_Akting.blend`. Video pratinjau `Popo_Akting.mp4` dirender pada resolusi QA 42% (404×302, Cycles OPTIX T4) tanpa trek audio.

## Daftar 8 Action (Frame 1–556)

| # | Kelompok | Frame | Action | Klip | Partner & Properti | Gerak yang diamati |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Akting | 1–56 | `AN_Popo_prone_follow_ball` | `#10` | Bola + karpet | Pipi dan dagu terkunci stabil pada lantai saat badan rebah; pupil (`Gaze`) mendahului dan mengikuti tepi bola yang menggelinding dari kanan ke kiri tepat di depan wajah dengan jeda kelopak singkat saat melintas. |
| 2 | Akting | 57–116 | `AN_Popo_hold_doubt_gaze` | `#11` | Karpet | Rotasi kepala (`Head`) dan tinggi alis ragu ditahan mantap sementara pandangan tetap tinggi; bukaan mulut menjadi aksen kecil (membulat lalu mengecil) dan rahang menutup rapat terlebih dahulu sebelum tatapan dilepas. |
| 3 | Akting | 117–196 | `AN_Popo_explain_to_hip` | `#22` | Karpet | Gaze mendahului tolehan ke atas, kedua siku terangkat membentuk ruang lega di depan dada saat menjelaskan, lalu turun dengan tangan kanan terkunci ke pinggang (`IK_Hand.R` mengikuti `Hips`) sementara lengan kiri dibiarkan bebas. |
| 4 | Akting | 197–268 | `AN_Popo_balustrade_turn` | `#30` | Pagar tangga (`balustrade`) | Popo duduk di undakan di balik pagar tangga yang menutupi tumpuan bawah; pupil (`Gaze`) berpindah lebih dulu di sela jeruji sebelum kepala menoleh, dan tinggi dagu dijaga agar kedua mata tetap terbaca bersih. |
| 5 | Akting | 269–340 | `AN_Popo_focus_art_and_person` | `#33` | Bobol (0,94) · meja gambar + karpet | Dua target `Gaze` bergantian (kertas gambar dan wajah Bobol), masing-masing mendahului rotasi kepala 3–4 frame; sudut tunduk `Head` dibatasi ≤ 14° agar mata tidak tertutup moncong saat kembali melihat gambar. |
| 6 | Akting | 341–408 | `AN_Popo_plead_hands_cheek` | `#41` | Karpet | Kedua target `IK_Hand.L/R` mengikuti transformasi tulang `Head` di setiap frame sehingga jarak telapak ke pipi tetap konstan saat alis dalam terangkat memohon dan kepala perlahan mendongak ke atas. |
| 7 | Akting | 409–484 | `AN_Popo_redirect_invite_lr` | `#51` | Ido (0,78), Bobol (0,86) · karpet | `Gaze` selalu berpindah lebih dulu dari kiri (Ido) ke kanan (Bobol) lalu melirik kembali ke kiri; telapak terbuka menghadap sedikit ke atas saat lengan naik mengajak, lalu turun ketika berpindah lawan bicara. |
| 8 | Akting | 485–556 | `AN_Popo_seated_answer` | `#65` | Kasur (`mattress`) | Tinggi `Hips` tetap konstan relatif terhadap permukaan kasur sepanjang dialog; kedua lengan awalnya terbuka lebar, lalu satu siku (kanan) turun saat mata menutup rapat (`Kelopak Senyum`) sementara lengan kiri tetap terbuka. |

## Membuat ulang & memeriksa

Jalankan dari root repositori menggunakan Blender 5.3. Opsi `--acting` memilih paket Gelombang 4:

```bash
blender -b --factory-startup --disable-autoexec --python-exit-code 1 \
  characters/popo/bluey-motion/Popo_Bluey_Expressive.blend \
  -P tools/halo_cats/build_physical.py -- --acting --build

blender -b --factory-startup --disable-autoexec --python-exit-code 1 \
  characters/popo/gerak-akting/Popo_Akting.blend \
  -P tools/halo_cats/build_physical.py -- --acting --check
```

[Koreografi](../../../tools/halo_cats/acting_actions.py) · [Properti panggung](../../../tools/halo_cats/physical_props.py) · [Peta waktu & frame QA](gerak.json).
