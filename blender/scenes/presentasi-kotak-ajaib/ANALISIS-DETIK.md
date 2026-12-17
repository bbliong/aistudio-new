# Analisis per detik — bluey-melambai-presentasi (5 dtk, 25fps)

Metode koreksi user: extract background tiap detik, ambil ekspresi Bluey tiap
detik, lalu petakan implementasinya ke rig Popo/Naoki sekarang. Hasil akhir
gambar saja: `storyboard-analisis-detik.png` (tanpa video/animatic).

## Background per detik
- t=0: shot beda, close profil. Dinding panel hijau + kusen pintu krem,
  Bingo mengintip di celah pintu. Kamera dekat.
- t=1: CUT ke kamar mandi. Dinding hijau vertikal, lis krem, holder tisu
  toilet kiri, toilet hijau pucat + topi ungu berbunga kanan, lantai ubin
  krem-hitam, jendela kecil kanan atas.
- t=2, 3, 4, akhir: plate sama persis, tidak ada elemen latar bergerak,
  kamera terkunci (locked-off). Kesimpulan: cukup 1 background plate statis
  untuk t=1-akhir + 1 shot pintu di awal; yang berubah hanya karakter.
  Latar pucat/sederhana, karakter lebih kontras — pola plate Bluey.

## Ekspresi per detik
- t=0: mata besar melirik kanan, alis netral, mulut terbuka kecil bicara.
- t=1: seringai gigi miring, mata lebar, alis naik; tangan kiri terangkat
  terbuka, kanan di pinggul.
- t=2: mulut terbuka lebar bicara, alis naik miring (khawatir/menjelaskan),
  mata melirik.
- t=3: mulut "O" kecil (penekanan/kaget ringan), mata lebar, alis naik.
- t=4: senyum lebar bergigi, mata cerah lebar, alis naik ramah.
- t=akhir: mata terpejam bangga, senyum miring, tangan kanan menunjuk diri,
  kiri tetap melambai.

## Implementasi rig kita (Popo/Naoki sekarang)
Basis gerak: `AN_Popo_49_present` (#8, 108f/4,5 dtk) memang turunan pola
presentasi ini. Shape key mulut tersedia: Jaw Mid/Open, Mouth A/I/U/E/O,
MBP/FV/SZ/L/TD, Smile, Grin, Laugh, Frown, Quiver, Snarl, Smirk.L/R.
Morph tangan: Kepal, Buka, Tunjuk, Genggam. Ekspresi ekstrem: EX_laugh,
EX_cry, EX_angry, EX_fear, EX_shy. eyeLook + smileLid + blinkCover ada.

- t=0: AN_Popo_door_peek_turns (#59) + AN_Popo_25_glance (#4);
  Mouth E/A + Jaw Mid, eyeLook menyamping.
- t=1: present (#8); Grin + Smirk.R, morph tangan Buka.
- t=2: present (#8) lanjut / AN_Popo_43_explain (#7); Mouth A+E,
  Frown ringan, eyeLook.
- t=3: present (#8); Mouth O + Jaw Mid, kedip ditahan.
- t=4: present (#8); Smile + Grin, smileLid sebagian. EX_laugh jangan
  full, terlalu lepas untuk senyum ini.
- t=akhir: akhir present (#8) + AN_Popo_47_point (#1) tangan kanan,
  morph Tunjuk, blinkCover/smileLid penuh, Smirk.

## Kekurangan rig / perlu dibuat
1. Pose profil menempel kusen + partner mengintip sinkron (t=0).
2. Gigi seringai belum setegas decal gigi; tangan persis di pinggul.
3. Alis naik-miring independen: belum ada shape key brow khusus
   (alis sekarang ikut outline/shader).
4. Mata melebar + pupil mengecil (t=3): perlu eye-widen shape key.
5. Transisi seringai ke senyum lebar masih lompat antar shape key.
6. Tunjuk-diri + lambai bersamaan (akhir) belum satu Action; perlu layer
   pose baru + garis mata terpejam yang tegas.
