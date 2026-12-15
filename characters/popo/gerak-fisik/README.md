# Popo · Gerak fisik

[Buka pemutar lokal](index.html) · [Empat kaki, duduk dan rebah](Popo_Empat_Kaki.mp4) · [Enam latihan](Popo_Fisik.mp4) · [Blender](Popo_Fisik.blend) · [Lembar pose](Pose.png)

Buka `index.html` langsung dari folder ini. Gerakan keenam dipilih saat halaman dibuka. Gunakan tombol **Putar**, **−1**, **+1**, pilihan kecepatan dan tombol nomor frame. Pilih **Semua gerakan** untuk memutar seluruh video 960 × 720 pada 24 fps, tanpa audio. Setiap aksi dimulai dengan potongan langsung.

## Gerakan kucing

![Langkah empat kaki, duduk, satu telapak terangkat dan rebah](Empat_Kaki.png)

| Frame Blender | Gerakan | Titik yang diperiksa |
| --- | --- | --- |
| 375–410 | Melangkah dengan empat kaki | Kaki depan dan kaki belakang diagonal maju bergantian. Ekor terangkat, kepala melihat arah jalan. |
| 411–434 | Duduk di lantai | Panggul turun, lutut membuka, dua telapak depan tetap dekat satu sama lain. |
| 435–468 | Mendongak dan mengangkat telapak | Tatapan mendahului kepala. Kaki depan kanan terangkat ke dada, lalu kembali menapak. |
| 469–518 | Mengantuk dan rebah | Bahu turun, kaki depan memanjang, mata memejam dan ekor beristirahat di samping badan. |

Rangkaian enam detik ini menggunakan acuan pose duduk dari tiga gambar yang diberikan dan siluet [merangkak](../../bambang/full-rig/06_merangkak/full_pose_merangkak.png), [duduk](../../bambang/full-rig/09_duduk_dan_gemuk/full_pose_duduk.png) dan [tiduran](../../bambang/full-rig/08_tiduran/full_pose_tiduran.png) Bambang. Waktu perpindahan dan gestur telapak dirancang untuk proporsi Popo. Payung, kertas dan latar pada acuan tidak ikut dibuat.

## Lima latihan lainnya

| Frame | Aksi | Kontak |
| --- | --- | --- |
| 1–48 | Lompat | Merendah, menolak, mencapai puncak pada 21, kembali menapak pada 27 dan meredam beban. |
| 49–114 | Mengambil bintang | Meraih mainan di lantai, menutup telapak kanan pada 70–75 dan mengangkatnya ke dekat wajah. |
| 115–190 | Menangkap bola | Kedua tangan menerima bola, siku melipat, lalu Popo melangkah sambil membawa bola. |
| 191–270 | Naik dan turun kursi | Meraih tepi bantalan, meloncat mundur ke dudukan, mengayun kaki, lalu turun ke lantai. |
| 271–374 | Menggendong | Mendekati Ido, meraih dengan dua tangan, mengangkat, melangkah dan menurunkan sampai kedua kaki Ido menapak. |

Ido dalam latihan ini memakai salinan [rig Ido](../../ido/halo-mata-hitam/Ido_Halo.blend) dengan tinggi sekitar 42% dari Popo agar bisa ditopang kedua tangannya. Ukuran ini hanya untuk studi. Desain asli dan ukuran karakter pada paket lain tetap sama.

## Mengedit di Blender

Buka `Popo_Fisik.blend` di Blender 5.3, gunakan tampilan kamera dan tekan Spasi. Timeline memiliki enam marker. Untuk mengulang bagian kucing, pilih rentang pratinjau 375–518. Pilih `ARM_Popo`, buka NLA Editor, pilih strip `AN_Popo_feline` dan tekan Tab untuk menyunting. Gunakan Alt+H bila perlu menampilkan kontrol tersembunyi dan aktifkan overlay viewport untuk melihat tulang.

Setiap strip memakai waktu lokal mulai frame 1. Posisi tubuh mengikuti `Hips` dan target IK dalam ruang `Root`. Gerak panggung, properti dan rig pendamping memakai timeline global. Jika memindahkan strip, pindahkan juga keyframe objek terkait dan marker kamera. Benda bergerak mengikuti keyframe yang diselaraskan dengan pergelangan. Bila arah tangan berubah, sesuaikan lintasan benda. Tekstur tersimpan di dalam file Blender.

## Membuat ulang

Jalankan dari folder utama proyek. Simpan salinan sebelum membuat ulang karena perintah ini menulis ulang hasil latihan. Opsi `--check` hanya melakukan pemeriksaan. Ganti dengan `--qa` untuk 36 gambar uji atau `--gpu` untuk render penuh melalui OptiX bila tersedia. Untuk CPU, hapus `--gpu`.

```powershell
$blender = 'C:/Program Files/Blender Foundation/Blender 5.3/blender.exe'
$flags = @('-b','--factory-startup','--disable-autoexec','--python-exit-code','1')
$build = 'tools/halo_cats/build_physical.py'
$file = 'characters/popo/gerak-fisik/Popo_Fisik.blend'
& $blender @flags characters/popo/bluey-motion/Popo_Bluey_Expressive.blend -P $build -- --build
& $blender @flags $file -P $build -- --check
& $blender @flags $file -P $build -- --gpu
& ./tools/halo_cats/export_physical.ps1 -Ffmpeg 'ffmpeg'
```

[Peta waktu](gerak.json) memuat ID klip untuk lima latihan awal dan frame pilihan untuk semua aksi. Lihat [studi gerak](../../../docs/bluey-reference/gerak-65/README.md) untuk catatan kontak yang terlihat dan bagian yang dirancang sendiri.
