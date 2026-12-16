# Contoh implementasi kucing baru

Moka adalah contoh latihan yang diuji pada salinan proyek. Jangan mendaftarkan Moka ke pemeran produksi saat pengguna meminta karakter lain. Contoh ini memperlihatkan cara menghasilkan satu kucing tanpa membuat paket JSON web.

![Belang di atas dan Moka di bawah pada frame 1, 35 dan 133](belang-moka.png)

Baca perbedaan di gambar dari kiri ke kanan. Saat diam, periksa sisi telinga, bentuk ekor dan garis pipi. Saat melambai, cek apakah bulu mata menutup dan peregangan bahu tetap wajar. Saat melompat, lihat telapak, ekor, tepi badan dan jarak bayangan. Kamera mengikuti skala masing-masing sehingga gambar ini tidak membandingkan tinggi.

## 1. Susun catatan desain sebelum menyunting

Catat ID folder, nama tampilan, gambar acuan, skala, warna dasar dan outline, sisi bercak, kaki, ujung ekor, mata kiri dan kanan, blush, bulu mata, aksesori, serta keluaran yang diminta. Tandai bagian belakang yang tidak terlihat sebagai asumsi. Pilih donor **per ciri**. Contohnya, Belang berbagi bentuk ekor dengan Ireng sambil mempertahankan corak tiga warna. Pisahkan karakter yang hanya berubah tekstur dari karakter yang perlu perubahan siluet.

Contoh Moka memakai bulu cokelat susu, satu telinga kiri gelap, bercak dahi, perut terang, ekor tebal Popo, pipi merah muda dan bulu mata. Skala kecil 0,70. Semua potongan berikut berada di [tools/halo_cats](../../../../blender/tools/halo_cats/). Sisipkan ke dalam fungsi atau tabel terkait. Pertahankan cabang lain.

## 2. Daftarkan profil dan palet

Di `profiles.py`, tambahkan satu baris dalam `PALETTES`. ID harus konsisten dengan nama folder. Generator menggunakan `key.capitalize()` sehingga `moka` menghasilkan `Moka_Halo.blend`, `Moka_Eye.png` dan `ARM_Moka`. `BATCHES` mengelompokkan pemeran. CLI memilih ID melalui `PALETTES`. Tambahkan ke kelompok hanya jika memang menjadi bagian produksi kelompok itu.

```python
    "moka": "B58A68 633F32 FFE7D2 FFEAD6 513529 65342A F3AB98 704735 FFF1E2",
```

Bila karakter sudah punya `character-full.json` dengan profil lengkap, gunakan jalur baca bawaan. Untuk contoh tanpa JSON, sisipkan di awal `profile(key)` sebelum pembacaan berkas.

```python
    if key == "moka":
        return {
            "gender": "female",
            "sizeClass": "small",
            "defaultScale": 0.70,
            "blush": True,
            "eyelashes": True,
        }
```

`palette()` memakai `zip` sehingga kelebihan nilai bisa terabaikan. Pastikan tepat sembilan kode hex. Untuk memeriksa pemetaan, dari root repo jalankan berikut setelah mengganti ID.

```powershell
python -c "import sys,re; sys.path.insert(0,'blender/tools/halo_cats'); import profiles as p; k='moka'; c=p.PALETTES[k].split(); assert len(c)==9 and all(re.fullmatch('[0-9A-Fa-f]{6}',h) for h in c); print(p.palette(k),p.profile(k))"
```

## 3. Gambar corak pada atlas

Di `coats.py` dalam `bake()`, sesudah `box("accent", 730, 760, 810, 840)` dan sebelum detail dalam telinga, tambahkan berikut.

```python
    if key == "moka":
        painted("accent", [(135, 180), (178, 220), (201, 244),
                           (243, 207), (256, 175)])
        box("accent", 239, 4, 371, 173)
        oval("light", 184, 675, 75, 102)
```

Urutan ini membuat bercak dahi, mengecat telinga .L lalu menerangkan perut. Lapisan pink dalam telinga dilukis belakangan. Periksa [peta dan cara proyeksi](tekstur-rig.md) bila posisi berbeda dari acuan.

Di `details.py` dalam `makeup()`, tambahkan baris ini ke kamus `tint` karena Moka memakai blush.

```python
            "moka": "F29288",
```

Untuk contoh ini bentuk dasar Popo, mata, ekor dan rumbai sudah sesuai. Tidak perlu cabang di `build.py`. Jika ekor harus ramping, ikuti perubahan di dua modul pada [bagian ekor](tekstur-rig.md#ekor-pipi-dan-aksesori).

## 4. Uji dan pasang

```powershell
$bl = 'C:\Program Files\Blender Foundation\Blender 5.3\blender.exe'
& ./.agents/skills/character-creation/scripts/preview-cat.ps1 -Id moka -Blender $bl
```

Uji memakai kode di disk. Simpan perubahan generator sebelum menjalankannya. Periksa PNG dan buka paket uji sesuai [panduan pemeriksaan](verifikasi.md). Bila varian siap, gunakan langkah produksi di [SKILL.md](../SKILL.md#bangun-dan-periksa). Untuk banyak karakter, selesaikan satu wakil tiap bentuk ekor atau jenis mata dahulu, lalu uji kelompok berikutnya. Catat hasil per ID agar kegagalan satu karakter tidak dianggap sebagai keberhasilan seluruh kelompok.
