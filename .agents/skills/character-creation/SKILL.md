---
name: character-creation
description: Buat atau revisi karakter kucing Blender untuk Puppet Studio dari ilustrasi referensi dengan rig Popo. Gunakan untuk membuat file .blend kucing lain seperti Popo, atlas Body dan Eye beserta outline, varian ekor, ukuran, blush, ekspresi, pose, atau animasi Halo.
---

# Membuat karakter kucing di Puppet Studio

Jika karakter sudah ada dan tugasnya menyusun adegan Blender, gunakan [Halo Scene](../halo-scene/SKILL.md) untuk menata latar, kamera dan interaksi pada salinan rig.

Baca `AGENTS.md` di root proyek. Gunakan [katalog Halo](../../../blender/docs/HALO_KUCING.md) untuk membandingkan hasil, [ilustrasi Popo](../../../blender/characters/popo/popo-reference.png) untuk melihat sudut pandang, dan [generator](../../../blender/tools/halo_cats/) untuk membuat varian. Semua perintah workflow Blender dijalankan dari folder `blender/` (atau prefix `blender/` dari root repo).
Untuk Popo Master, dialog dua kucing, kontak bola, ekspresi pendengar dan WAV, ikuti [panduan rig dan dialog](references/dialog-halo.md).

## Pilih jalur kerja

Untuk gerak, gestur tangan dan mimik kucing, cari padanan di [studi 65 klip dan penerapan pada rig Popo](../../../references/bluey-reference/gerak-65/README.md). Jalankan `python3 blender/tools/studi_gerak.py <kata>` dari root. Pilih pose berdasarkan tumpuan dan maksud gerak. Cek kontrol yang benar-benar ada pada file Blender tujuan, terutama kelopak dan tangan.

Untuk gerak fisik, jalankan `python3 blender/tools/studi_gerak.py --latihan <kata atau ID>` dan baca [panduan latihan](../../../references/bluey-reference/gerak-65/README.md#latihan-fisik-untuk-rig). Mulai dari 15 untuk lompat, 18 dan 27 untuk menangkap dan melepas bola, 52 dan 45 untuk mengangkat dan menurunkan anak, 60 untuk naik kursi. Bedakan pose yang terlihat dari bagian tertutup kamera. Tentukan kapan telapak, benda atau karakter lain menanggung beban. Periksa satu frame sebelum dan sesudah perpindahan tumpuan, termasuk saat dua penanda membulat ke frame Blender yang sama.

| Permintaan | Langkah dan hasil |
| --- | --- |
| Kucing baru seperti Popo | Ikuti [contoh Moka](references/kucing-baru.md) untuk mendaftarkan ID, membuat corak dan menguji satu varian sebelum bekerja secara bertahap. |
| Koreksi satu karakter | Bandingkan paket saat ini dengan referensi. Pilih perubahan terkecil lewat [peta UV dan rig](references/tekstur-rig.md). Jika ada suntingan manual di Blender, pertahankan pada salinan paket atau pindahkan ke generator sebelum membangun ulang. |
| Tekstur saja | Gunakan uji terisolasi di bawah. Serahkan PNG yang diminta dan jelaskan jika hasil juga memerlukan material, UV, atau geometri baru. |
| Rig, ekspresi atau video | Baca [peta UV dan rig](references/tekstur-rig.md) serta [uji dan penyerahan](references/verifikasi.md). Jika pengguna meminta rig netral, buat salinan terpisah, nonaktifkan NLA pada salinan, kosongkan aksi aktif, pulihkan pose dan properti kontrol, lalu periksa IK dan ekspresi. Simpan performa Halo asli. |
| Membuat ulang animasi Popo | Ikuti [panduan animasi Popo](references/animasi-popo.md) untuk membangun ulang, memeriksa (`--check`/`--qa`), dan mengekspor paket `bluey-motion`, `studi-gerak`, `bicara`, `gerak-fisik`, `gerak-kucing`, `gerak-lari` (Gelombang 1: 18 latihan), `gerak-benda` (Gelombang 2: 13 latihan), `gerak-interaksi` (Gelombang 3: 14 latihan), atau `gerak-akting` (Gelombang 4: 8 latihan — katalog 71/71 lengkap). |
| Adaptasi gerak & viseme Popo ke kucing Halo lain | Baca [audit adaptasi karakter](../../../blender/docs/ADAPTASI-KARAKTER.md). Gunakan `blender/tools/halo_cats/adapt_popo_motion.py -- --build` / `--check` untuk membangun paket `blender/characters/<id>/gerak-popo/` (71 Action Popo + 21 shape key viseme + 4 jari + kelopak Bingo) bagi 10 kucing Halo kompatibel tanpa mengubah `<Nama>_Halo.blend` sumber. |
| Model manusia seperti Naoki | Jalur terpisah di `blender/tools/naoki_v2/`. Jangan salin indeks mesh, jumlah tulang, driver, atau pengujian Naoki ke kucing. |
| Adegan pemain web | Ikuti aturan paket ilustrasi, rig dan skinning di `AGENTS.md`. Berkas Blender tidak mendaftarkan karakter ke pemain web. |

## Pose alami kucing

Gunakan [gerak fisik Popo](../../../blender/characters/popo/gerak-fisik/README.md) dan [gerak alami kucing Popo](../../../blender/characters/popo/gerak-kucing/README.md) sebagai acuan dasar untuk perilaku kucing. Saat berjalan santai, menunggu atau beristirahat, pertimbangkan empat kaki, duduk bertumpu pada pinggul dan rebah. Pertahankan pose dua kaki saat aksi atau arahan adegan memerlukannya. Di [skrip gerak fisik](../../../blender/tools/halo_cats/physical_actions.py), lihat `feline` dan Action `AN_Popo_feline` pada frame 375–518. Di [skrip gerak kucing](../../../blender/tools/halo_cats/cat_actions.py), lihat empat Action `AN_Popo_wake`, `AN_Popo_stretch`, `AN_Popo_wash`, dan `AN_Popo_pounce` pada frame 1–312. Untuk perintah `--build`, `--check`, `--qa`, `--gpu`, dan ekspor MP4, baca [panduan membuat ulang animasi Popo](references/animasi-popo.md).

- Saat berjalan, gerakkan kaki depan dan kaki belakang sisi berlawanan secara bergantian. Periksa telapak yang tetap menapak, arah kepala dan lengkung ekor dari samping serta tiga perempat.
- Saat duduk, lipat kaki belakang ke samping, rapatkan telapak depan dan turunkan ekor. Satu telapak depan bisa memberi isyarat bila kaki depan lain dan pinggul tetap menopang badan.
- Saat rebah, turunkan bahu, majukan kaki depan, dekatkan kepala ke telapak dan beri jeda pada ekor. Cek batas bawah mesh dada dan pipi terhadap lantai selain posisi kontrol IK.
- Terapkan gerak di ruang lokal rig masing-masing. Sesuaikan jangkauan, panjang ekor, jarak telapak, ukuran kepala dan bayangan. Skala kecil Ido di latihan menggendong hanya berlaku di file studi Popo.

## Tetapkan desain dari referensi

Untuk varian terbaru kucing Halo, buka [paket mata putih dan pupil hitam](../../../blender/docs/HALO_KUCING.md#mata-putih-dan-pupil-hitam). Cupi tetap bermata dua warna. Ido, Pobi dan Pobo adalah kembar tiga. Gunakan kepala Ido di `blender/characters/ido/halo-mata-hitam/` sebagai acuan bersama lewat `blender/tools/halo_cats/monochrome.py`. Jaga warna, corak, ekor dan profil tiap karakter. Perintah `build.py` di bawah membuat versi awal di folder `halo/`.

1. Buka ilustrasi pengguna atau gambar di `shared/characters/<id>/`. Periksa tampak depan dan tiga perempat. Catat sisi telinga yang gelap, bercak wajah, ujung ekor, kaus kaki, warna kedua mata, dan aksesori. Bedakan sisi tubuh karakter dari sisi layar. Jika belum ada gambar, gunakan deskripsi eksplisit pengguna atau minta referensi yang diperlukan.
2. Untuk Blender, gunakan skala dari `profiles.py` melalui `profile(key)`. Poncat, Pontu, Pobo, Pobi, dan Ido sama-sama berskala 0,70. Cek bentuk ekor terhadap katalog Halo. Belang mengikuti Ireng, Bobol mengikuti Popo, dan Ido berekor ramping melengkung. Pertahankan corak masing-masing. Pada pemeran Halo, karakter perempuan memakai blush dan bulu mata. Ikuti profil atau arahan pengguna untuk karakter baru.
3. Pilih keluaran sesuai permintaan. Untuk tekstur saja, uji pada salinan rig dan serahkan PNG yang dibutuhkan. Untuk paket animasi, gunakan sumber `blender/characters/popo/Popo_Halo.blend` beserta empat PNG di sebelahnya. Folder `blender/characters/popo/halo/` berisi varian hasil. Untuk anatomi lain, evaluasi rig yang cocok sebelum memakai ulang peta UV dan kontrol kucing.

## Daftarkan varian baru

Pakai ID huruf kecil yang sesuai dengan nama folder. Untuk karakter yang sudah terdaftar, ubah hanya bagian yang diperlukan. File berikut berada di `blender/tools/halo_cats/`.

- **`profiles.py`** — Tambahkan entri `PALETTES` berisi sembilan warna sRGB hex enam digit tanpa tanda pagar, dipisahkan spasi. Urutannya `fur ink bib brow nose smile pink accent light`. Fungsi `profile(key)` membaca `profile` dari `character-full.json`. Jika belum ada paket tersebut, tambahkan profil lokal seperti Pobi dan Pobo dengan `gender`, `sizeClass`, `defaultScale`, `blush`, dan `eyelashes`. Pertahankan JSON bersama saat pekerjaan hanya untuk Blender.
- **`coats.py`** — Gunakan `paint_uv()` untuk menemukan wilayah tiap bagian tubuh. Tambahkan corak dalam `bake()` pada peta 1024 unit yang dirender menjadi atlas 2048 px. Cek hasil warna dan garis tepi secara berpasangan. Contoh Bobol memperlihatkan belang, Poncat dan Pontu memperlihatkan asimetri telinga.
- **`details.py`** — Jika `blush` aktif, daftarkan warna pipi di tabel `tint` dalam `makeup()` agar pencarian berdasarkan ID berhasil. Ikuti bentuk kepala untuk pipi dan shape key kedipan untuk bulu mata. Ubah `silhouette()` jika volume pipi atau ekor berbeda. Pertahankan bobot skinning dan urutan verteks yang dipakai rig.
- **`build.py`** — Mata memakai tekstur dasar Popo yang disalin dengan nama baru. Untuk warna mata berbeda, lihat material per sisi milik Cupi. Pasang aksesori pada kontrol yang sesuai seperti lonceng Bambang. Pertahankan induk skala, kontrol kaki, bayangan, dan jalur relatif tekstur.

## Uji varian tanpa menimpa hasil

Jalankan [preview-cat.ps1](scripts/preview-cat.ps1) setelah ID terdaftar. Contoh berikut membangun ulang Belang **di salinan** dari kode generator saat ini. Skrip menyalin sumber Popo, modul Python dan profil yang diperlukan, lalu menjalankan build, poses, check dan preview. Tidak ada video yang dibuat. Gunakan direktori uji baru yang dicetak skrip setiap kali memeriksa perubahan.

```powershell
$bl = 'C:\Program Files\Blender Foundation\Blender 5.3\blender.exe'
& ./.agents/skills/character-creation/scripts/preview-cat.ps1 -Id belang -Blender $bl
```

Buka `preview/<id>1.png`, `<id>35.png`, `<id>133.png` di folder uji. Bandingkan dengan referensi dan dengan versi sebelumnya. Untuk menguji hasil produksi yang sudah ada tanpa membangunnya kembali, pilih perintah `check` dan `preview` langsung di bawah. Periksa [cakupan tes dan penyerahan](references/verifikasi.md) sebelum mengganti paket.

## Bangun dan periksa

Gunakan Blender 5.3. Perintah berikut menulis ke paket produksi. Contoh PowerShell ini mengasumsikan folder tujuan `blender/characters/<id>/halo/` kosong dan ID telah terdaftar. Ganti nilai `$id` sesuai target. Jika Blender tersedia di PATH, gunakan `$bl = 'blender'`.

```powershell
$bl = 'C:\Program Files\Blender Foundation\Blender 5.3\blender.exe'
$id = 'belang'
$flags = @('-b','--factory-startup','--disable-autoexec','--python-exit-code','1','-P')
& $bl @flags blender/tools/halo_cats/build.py -- $id
if ($LASTEXITCODE) { throw 'Pembuatan karakter gagal' }
& $bl @flags blender/tools/halo_cats/poses.py -- $id
if ($LASTEXITCODE) { throw 'Pembuatan pose gagal' }
& $bl @flags blender/tools/halo_cats/render.py -- check out/halo_cats $id
if ($LASTEXITCODE) { throw 'Pemeriksaan rig gagal' }
& $bl @flags blender/tools/halo_cats/render.py -- preview out/halo_cats $id
if ($LASTEXITCODE) { throw 'Render pratinjau gagal' }
```

Untuk memeriksa paket yang sudah ada, jalankan hanya `check` dan `preview`. Untuk revisi, simpan salinan pekerjaan manual sebelum memakai `build.py -- --replace <id>`. Perintah itu membuat ulang tekstur dan Blender dari sumber. Jalankan kembali `poses.py` untuk menyimpan enam thumbnail karakter. Video lama perlu dirender ulang jika desain berubah.

- Bandingkan frame 1, 35, dan 133 dengan referensi. Cek sambungan lengan, kedipan, garis luar, kontak kaki dan bayangan saat melompat. Bandingkan ukuran pada garis lantai dan kamera yang sama karena kamera individual menyesuaikan skala.
- Bila diminta video, ikuti [perintah render dan FFmpeg](../../../blender/docs/HALO_KUCING.md#pemeriksaan-di-repositori). Tinjau juga frame 88, 123, 159 dan peralihan 192 ke 1. Klip Halo berdurasi 8 detik pada 24 fps. Pastikan video yang diserahkan cocok dengan file Blender terakhir.
- Buka kembali `<Nama>_Halo.blend` bersama `Body.png`, `Body_Outline.png`, `<Nama>_Eye.png`, dan `eye_outline.png`. Untuk paket lengkap, tempatkan `<Nama>_Halo.mp4` di folder yang sama. Jalankan verifikasi proyek sesuai `AGENTS.md`. Laporkan hasil, lokasi file, serta bagian desain yang masih berupa perkiraan.
