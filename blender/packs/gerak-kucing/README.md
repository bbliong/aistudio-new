# Popo · Gerak alami kucing

[Buka pemutar](index.html) · [Putar video 13 detik](Popo_Kucing.mp4) · [Buka rig dan empat Action Blender](Popo_Kucing.blend) · [Lihat 24 pose](Pose.png)

![Popo bangun, menggeliat, membersihkan pipi dan menerkam bola](Ringkas.png)

Popo mulai dari pose rebah di akhir [latihan sebelumnya](../gerak-fisik/README.md). Empat latihan ini memakai kamera dan rentang waktu sendiri, dengan potongan langsung antaraksi. Gerak telinga saat bangun menunjukkan respons terhadap suara yang dibayangkan. Video tidak memiliki trek audio.

| Frame | Aksi | Gerak yang diamati |
| --- | --- | --- |
| 1–68 | `AN_Popo_wake` | Telinga kanan menyentak saat mata masih tertutup. Popo membuka kelopak, menoleh, lalu menarik dua telapak ke bawah dada. |
| 69–136 | `AN_Popo_stretch` | Dua kaki depan maju bergantian. Pinggul dan ekor naik, mulut terbuka saat menguap lalu badan kembali tegak di atas empat kaki. |
| 137–222 | `AN_Popo_wash` | Sambil duduk, Popo bertumpu pada kaki depan kiri. Kaki kanan bergantian mendekati mulut dan mengusap pipi hingga pangkal telinga. |
| 223–312 | `AN_Popo_pounce` | Mengikuti bola, merendah, mengayunkan ekor dan melompat. Bola bergulir setelah tersentuh pada F276. Mulai F297 telapak kanan menahan bola. |

## Meninjau atau mengedit

Di pemutar, pilih satu gerakan atau **Semua gerakan**. Gunakan tombol nomor frame untuk melihat pose dan pilihan 0,25× untuk memperlambat gerak. Simpan `index.html` berdampingan dengan MP4.

Di Blender 5.3 buka `Popo_Kucing.blend`. Tekstur tersimpan di dalam file. Marker mengatur pergantian kamera. Gunakan NLA Editor pada `ARM_Popo` untuk menyunting strip. Waktu tiap Action mulai dari 1. Panggul dan keempat target IK bergerak dalam koordinat lokal `Root`. Bola mini dan bayangan telapak memakai keyframe pada waktu adegan. Jika menyunting gerak telapak, sesuaikan lintasan bola dan bayangannya juga.

## Membuat ulang

Jalankan dari root repositori. Simpan salinan sebelum membangun ulang bila file latihan sudah disunting manual. Opsi `--cats` memilih rangkaian gerak kucing. Untuk memeriksa rig saja gunakan `--check`. Gunakan `--qa` untuk 24 frame pilihan. Untuk render penuh lewat CPU, hilangkan `--gpu`.

```powershell
$bl = 'C:/Program Files/Blender Foundation/Blender 5.3/blender.exe'
$flags = @('-b','--factory-startup','--disable-autoexec','--python-exit-code','1')
$script = 'tools/halo_cats/build_physical.py'
$file = 'characters/popo/gerak-kucing/Popo_Kucing.blend'
& $bl @flags characters/popo/bluey-motion/Popo_Bluey_Expressive.blend -P $script -- --cats --build
& $bl @flags $file -P $script -- --cats --check
& $bl @flags $file -P $script -- --cats --gpu
& ./tools/halo_cats/export_physical.ps1 -Cats -Ffmpeg 'ffmpeg'
```

[Koreografi](../../../tools/halo_cats/cat_actions.py) · [Peta waktu dan pose pilihan](gerak.json). Gerakan dirancang pada rig Popo tanpa pemetaan satu lawan satu ke klip sumber.
