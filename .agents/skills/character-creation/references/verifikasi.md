# Pemeriksaan dan penyerahan paket Halo

## Pilih jenis uji

- **Uji kode generator.** Jalankan [preview-cat.ps1](../scripts/preview-cat.ps1) dengan satu ID. Hasil berada di `out/halo_cats/trial-<id>-<unik>/`. Skrip tidak membaca perubahan manual dalam paket hasil dan tidak menyalin video lama. Jika generator baru bergantung pada file tambahan, tambahkan sumber tersebut ke daftar salin sebelum menguji.
- **Uji file karakter di proyek.** Gunakan `render.py -- check` dan `preview` pada paket produksi sesuai [panduan utama](../SKILL.md#bangun-dan-periksa). Keduanya membuka ulang file tanpa menyimpan perubahan scene. Gunakan direktori keluaran unik bila ingin mempertahankan gambar lama.
- **Uji beberapa karakter.** Untuk perubahan bersama, gunakan satu panggilan dengan ID terpisah spasi. Contoh berikut menjalankan pemeriksaan terhadap seluruh pemeran awal tanpa membangun ulang.

```powershell
$bl = 'C:\Program Files\Blender Foundation\Blender 5.3\blender.exe'
$flags = @('-b','--factory-startup','--disable-autoexec','--python-exit-code','1','-P')
$ids = @('bambang','belang','popo','bobol','cupi','ido','ireng','pobi','pobo','poncat','pontu')
& $bl @flags blender/tools/halo_cats/render.py -- check out/halo_cats/qa @ids
if ($LASTEXITCODE) { throw 'Periksa ID terakhir dan traceback Blender' }
```

## Apa yang dibuktikan oleh check

| Pemeriksaan otomatis saat ini | Pemeriksaan visual atau manual yang masih perlu |
| --- | --- |
| 38 tulang, satu track NLA aktif, 1–192 pada 24 fps, enam aset dengan preview | Pastikan thumbnail milik karakter baru dan aksi berjalan saat Space ditekan. |
| Skala dunia dan properti ukuran, visibilitas jumbai, keberadaan blush dan bulu mata sisi .L | Periksa kedua sisi, bentuk ekor dan perbandingan skala dalam kamera tetap. |
| Empat jalur eksternal tersedia, gambar termuat, driver valid | Periksa nama berkas, jalur relatif, atlas benar, warna mata, garis kaki dan kilau hidung. |
| Translasi tulang frame 1 dan 193 serta kontak IK kaki pada sampel tertentu | Periksa juga rotasi, mata, bayangan dan transisi frame 192 ke 1. Frame 193 hanya untuk pemeriksaan. |

Buka ketiga frame preview secara berdampingan. Periksa pose diam, kedipan dan lompatan. Untuk video, periksa tambahan frame 88, 105, 123, 159–160 dan sambungan akhir. Jika tampilan berubah antarpose, telusuri pose REST, bentuk dan UV sebelum mengubah pencahayaan atau kamera.

## Telusuri kegagalan

| Gejala | Pemeriksaan pertama |
| --- | --- |
| ID ditolak atau direktori tidak kosong | Periksa ejaan, duplikasi, entri PALETTES dan isi folder tujuan. Gunakan uji di salinan untuk menghindari penimpaan. |
| KeyError saat makeup atau silhouette | Periksa tint untuk blush, kamus faktor pipi atau ekor, serta nama objek pada sumber Popo. |
| Tekstur magenta setelah dipindah | Buka folder hasil terpisah dan pastikan empat PNG terletak di samping .blend dengan nama persis dan jalur `//`. |
| Mata berubah arah saat diubah ukurannya | Periksa node NORMALIZE antara transformasi vektor dan Separate XYZ serta apakah induk skala diterapkan dua kali. |
| Pose masih menampilkan Popo | Jalankan poses.py pada hasil build terakhir. Check hanya memastikan preview ada. |
| MP4 masih memperlihatkan desain lama | Gunakan direktori frame baru. Render ulang semua frame dan enkode ulang, lalu buka video hasil. |

## Pasang dan serahkan

Untuk revisi, simpan salinan folder sebelumnya di lokasi terpisah. `--replace` menulis ulang .blend dan PNG. `poses.py` juga menyimpan ulang .blend. Jika sumber generator belum memuat pekerjaan manual, jangan mengganti berkas itu tanpa menggabungkan perubahannya. Hentikan proses pada tahap yang gagal dan pertahankan paket terakhir yang berfungsi.

Untuk video lengkap, ikuti [contoh FFmpeg](../../../../blender/docs/HALO_KUCING.md#pemeriksaan-di-repositori). Ganti ID dan nama tampilan, pastikan urutan `halo_0001.png` sampai `halo_0192.png` lengkap. Hasil Halo standar adalah MP4 H.264, 24 fps, delapan detik tanpa audio. Setelah verifikasi, tempatkan video bersama .blend dan empat PNG dalam `blender/characters/<id>/halo/`. Bila hanya memperbarui model, jelaskan jika video sebelumnya belum diperbarui.

Jalankan tes proyek dari root sesuai AGENTS.md. Laporkan ID, path paket, referensi desain, hasil check dan frame yang ditinjau. Nyatakan bagian yang masih perkiraan atau belum diverifikasi. Bedakan paket uji di out dari paket akhir yang benar-benar sudah dipasang.
