---
name: character-creation
description: Buat atau revisi karakter kucing Blender untuk Puppet Studio dari ilustrasi referensi dengan rig Popo. Gunakan untuk permintaan tekstur tubuh dan mata, perbedaan corak, ukuran, blush, pose, atau animasi Halo pada karakter baru.
---

# Membuat karakter kucing di Puppet Studio

Baca `AGENTS.md` di root proyek. Gunakan [katalog Halo](../../../HALO_KUCING.md) untuk membandingkan hasil, [ilustrasi Popo](../../../characters/popo/popo-reference.png) untuk melihat sudut pandang, dan [generator](../../../tools/halo_cats/) untuk membuat varian. Semua perintah dijalankan dari root repo.

## Tetapkan desain dari referensi

1. Buka ilustrasi pengguna atau gambar di `characters/<id>/`. Periksa tampak depan dan tiga perempat. Catat sisi telinga yang gelap, bercak wajah, ujung ekor, kaus kaki, warna kedua mata, dan aksesori. Bedakan sisi tubuh karakter dari sisi layar. Jika belum ada gambar, gunakan deskripsi eksplisit pengguna atau minta referensi yang diperlukan.
2. Cocokkan ukuran dan ciri wajah dengan profil resmi. Pertahankan skala per karakter. Pada pemeran Halo, karakter perempuan memakai blush dan bulu mata. Pakai profil atau arahan pengguna untuk karakter baru, jangan menebak dari warna.
3. Pilih keluaran sesuai permintaan. Untuk tekstur saja, uji pada salinan rig dan serahkan PNG yang dibutuhkan. Untuk paket animasi, gunakan sumber `characters/popo/Popo_Halo.blend` beserta empat PNG di sebelahnya. Folder `characters/popo/halo/` berisi varian hasil. Untuk anatomi lain, evaluasi rig yang cocok sebelum memakai ulang peta UV dan kontrol kucing.

## Daftarkan varian baru

Pakai ID huruf kecil yang sesuai dengan nama folder. Untuk karakter yang sudah terdaftar, ubah hanya bagian yang diperlukan. File berikut berada di `tools/halo_cats/`.

- **`profiles.py`** — Tambahkan entri `PALETTES` berisi sembilan warna sRGB hex enam digit tanpa tanda pagar, dipisahkan spasi. Urutannya `fur ink bib brow nose smile pink accent light`. Fungsi `profile(key)` membaca `profile` dari `character-full.json`. Jika belum ada paket tersebut, tambahkan profil lokal seperti Pobi dan Pobo dengan `gender`, `sizeClass`, `defaultScale`, `blush`, dan `eyelashes`. Pertahankan JSON bersama saat pekerjaan hanya untuk Blender.
- **`coats.py`** — Gunakan `paint_uv()` untuk menemukan wilayah tiap bagian tubuh. Tambahkan corak dalam `bake()` pada peta 1024 unit yang dirender menjadi atlas 2048 px. Cek hasil warna dan garis tepi secara berpasangan. Contoh Bobol memperlihatkan belang, Poncat dan Pontu memperlihatkan asimetri telinga.
- **`details.py`** — Jika `blush` aktif, daftarkan warna pipi di tabel `tint` dalam `makeup()` agar pencarian berdasarkan ID berhasil. Ikuti bentuk kepala untuk pipi dan shape key kedipan untuk bulu mata. Ubah `silhouette()` jika volume pipi atau ekor berbeda. Pertahankan bobot skinning dan urutan verteks yang dipakai rig.
- **`build.py`** — Mata memakai tekstur dasar Popo yang disalin dengan nama baru. Untuk warna mata berbeda, lihat material per sisi milik Cupi. Pasang aksesori pada kontrol yang sesuai seperti lonceng Bambang. Pertahankan induk skala, kontrol kaki, bayangan, dan jalur relatif tekstur.

## Bangun dan periksa

Gunakan Blender 5.3. Contoh PowerShell ini mengasumsikan folder tujuan `characters/<id>/halo/` kosong dan ID telah terdaftar. Ganti nilai `$id` sesuai target. Jika Blender tersedia di PATH, gunakan `$bl = 'blender'`.

```powershell
$bl = 'C:\Program Files\Blender Foundation\Blender 5.3\blender.exe'
$id = 'belang'
$flags = @('-b','--factory-startup','--disable-autoexec','--python-exit-code','1','-P')
& $bl @flags tools/halo_cats/build.py -- $id
if ($LASTEXITCODE) { throw 'Pembuatan karakter gagal' }
& $bl @flags tools/halo_cats/poses.py -- $id
if ($LASTEXITCODE) { throw 'Pembuatan pose gagal' }
& $bl @flags tools/halo_cats/render.py -- check out/halo_cats $id
if ($LASTEXITCODE) { throw 'Pemeriksaan rig gagal' }
& $bl @flags tools/halo_cats/render.py -- preview out/halo_cats $id
if ($LASTEXITCODE) { throw 'Render pratinjau gagal' }
```

Untuk memeriksa paket yang sudah ada, jalankan hanya `check` dan `preview`. Untuk revisi, simpan salinan pekerjaan manual sebelum memakai `build.py -- --replace <id>`. Perintah itu membuat ulang tekstur dan Blender dari sumber. Jalankan kembali `poses.py` untuk menyimpan enam thumbnail karakter. Video lama perlu dirender ulang jika desain berubah.

- Bandingkan frame 1, 35, dan 133 dengan referensi. Cek sambungan lengan, kedipan, garis luar, kontak kaki dan bayangan saat melompat. Bandingkan ukuran pada garis lantai dan kamera yang sama karena kamera individual menyesuaikan skala.
- Bila diminta video, ikuti [perintah render dan FFmpeg](../../../HALO_KUCING.md#pemeriksaan-di-repositori). Tinjau juga frame 88, 123, 159 dan peralihan 192 ke 1. Klip Halo berdurasi 8 detik pada 24 fps. Pastikan video yang diserahkan cocok dengan file Blender terakhir.
- Buka kembali `<Nama>_Halo.blend` bersama `Body.png`, `Body_Outline.png`, `<Nama>_Eye.png`, dan `eye_outline.png`. Untuk paket lengkap, tempatkan `<Nama>_Halo.mp4` di folder yang sama. Jalankan verifikasi proyek sesuai `AGENTS.md`. Laporkan hasil, lokasi file, serta bagian desain yang masih berupa perkiraan.
