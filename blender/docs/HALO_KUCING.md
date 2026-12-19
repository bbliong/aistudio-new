# Halo! • 11 kucing

## Mata putih dan pupil hitam

Sepuluh karakter menggunakan tekstur mata Bingo di folder `halo-mata-hitam` masing-masing. Buka file Blender di bawah untuk melihat animasinya. Setiap folder juga berisi empat PNG yang harus tetap bersama file Blender. [Cupi](../characters/cupi/halo/Cupi_Halo.blend) mempertahankan mata biru muda dan krem.

Kembar tiga [Taytay](../characters/pobi/halo-mata-hitam/Pobi_Halo.blend), [Ido](../characters/ido/halo-mata-hitam/Ido_Halo.blend), dan [Pobo](../characters/pobo/halo-mata-hitam/Pobo_Halo.blend) berbagi bentuk kepala bulat, telinga pendek dan bentuk mata. Ketiganya memakai skala 0,70 dengan corak dan ekor masing-masing.

![Taytay, Ido, dan Pobo dari kiri ke kanan](halo_cats/kembar-tiga.png)

Karakter lainnya meliputi [Bambang](../characters/bambang/halo-mata-hitam/Bambang_Halo.blend), [Belang](../characters/belang/halo-mata-hitam/Belang_Halo.blend), [Ireng](../characters/ireng/halo-mata-hitam/Ireng_Halo.blend), [Popo](../characters/popo/halo-mata-hitam/Popo_Halo.blend), [Bobol](../characters/bobol/halo-mata-hitam/Bobol_Halo.blend), [Poncat](../characters/poncat/halo-mata-hitam/Poncat_Halo.blend), dan [Pontu](../characters/pontu/halo-mata-hitam/Pontu_Halo.blend).

Untuk membuat salinan baru, pilih folder keluaran kosong. Generator mengambil bentuk kepala kembar tiga dari paket Ido di atas. Opsi `--ido-source` menerima folder lain berisi `Ido_Halo.blend` beserta teksturnya. Generator memperbarui enam pratinjau pose dan memeriksa rig.

```powershell
blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/halo_cats/monochrome.py -- --output out/halo_cats/contoh ido pobi pobo
```

## Versi awal dan video

Buka file Blender 5.3 pilihanmu dan tekan **Spasi**. Setiap karakter memakai gerakan Popo yang sama selama 8 detik tanpa suara, dari frame 1 sampai 192 pada 24 fps. Kamera tiap file mengikuti ukuran karakter supaya wajah dan gerakan mudah dilihat. Untuk membandingkan tinggi, lihat [video bersama](halo_cats/Halo_11_Kucing.mp4) atau [gambar seluruh karakter](halo_cats/semua.png).

| Tahap | Karakter | Profil | Skala | Ciri | File |
|---|---|---|---|---|---|
| 1 | Bambang | Laki-laki | 1,18 | Kalung dan lonceng merah | [Blender](../characters/bambang/halo/Bambang_Halo.blend) · [MP4](../characters/bambang/halo/Bambang_Halo.mp4) |
| 1 | Belang | Perempuan | 0,98 | Tiga warna, bentuk ekor sama dengan Ireng | [Blender](../characters/belang/halo/Belang_Halo.blend) · [MP4](../characters/belang/halo/Belang_Halo.mp4) |
| 1 | Popo / Pupu | Perempuan | 0,70 | Bulu krem dan bintik pipi | [Blender](../characters/popo/halo/Popo_Halo.blend) · [MP4](../characters/popo/halo/Popo_Halo.mp4) |
| 2 | Bobol / Oren | Perempuan | 0,72 | Ekor besar seperti Popo, belang jingga dan ujung putih | [Blender](../characters/bobol/halo/Bobol_Halo.blend) · [MP4](../characters/bobol/halo/Bobol_Halo.mp4) |
| 2 | Cupi | Perempuan | 0,96 | Dua warna mata | [Blender](../characters/cupi/halo/Cupi_Halo.blend) · [MP4](../characters/cupi/halo/Cupi_Halo.mp4) |
| 2 | Ido | Perempuan | 0,70 | Ekor ramping melengkung dengan tiga bintik jingga | [Blender](../characters/ido/halo/Ido_Halo.blend) · [MP4](../characters/ido/halo/Ido_Halo.mp4) |
| 2 | Ireng | Laki-laki | 1,00 | Kembaran Belang, bulu hitam | [Blender](../characters/ireng/halo/Ireng_Halo.blend) · [MP4](../characters/ireng/halo/Ireng_Halo.mp4) |
| 3 | Taytay | Laki-laki | 0,70 | Ekor gelap, pipi bergaris | [Blender](../characters/pobi/halo/Pobi_Halo.blend) · [MP4](../characters/pobi/halo/Pobi_Halo.mp4) |
| 3 | Pobo | Laki-laki | 0,70 | Bulu abu kecokelatan | [Blender](../characters/pobo/halo/Pobo_Halo.blend) · [MP4](../characters/pobo/halo/Pobo_Halo.mp4) |
| 3 | Poncat | Laki-laki | 0,70 | Satu telinga gelap | [Blender](../characters/poncat/halo/Poncat_Halo.blend) · [MP4](../characters/poncat/halo/Poncat_Halo.mp4) |
| 3 | Pontu | Perempuan | 0,70 | Dua telinga gelap | [Blender](../characters/pontu/halo/Pontu_Halo.blend) · [MP4](../characters/pontu/halo/Pontu_Halo.mp4) |

## Mengedit karakter

- Untuk rig Blender Halo, Poncat, Pontu, Pobo, Taytay dan Ido memakai skala kecil yang sama (0,70). Fungsi `profile()` di `blender/tools/halo_cats/profiles.py` menerapkan ukuran ini tanpa mengubah profil adegan 2D.
- Pertahankan empat tekstur di folder yang sama dengan file Blender. Nama filenya `Body.png`, `Body_Outline.png`, `<Nama>_Eye.png`, dan `eye_outline.png`. Pindahkan seluruh folder `halo` kalau ingin memakai satu karakter di proyek lain.
- Pilih `ARM_<Nama>` di Pose Mode untuk mengedit rig. Buka NLA Editor untuk mengatur klip dan Asset Browser di Current File untuk melihat enam pose. Petunjuk tambahan tersedia di Text Editor pada teks `MULAI DI SINI`.
- Objek induk `<Nama> • Skala` mengatur tinggi karakter dan bayangan. Pertahankan skala tersebut saat menggabungkan beberapa karakter. Enam karakter perempuan memakai blush dan bulu mata yang bergerak saat berkedip.
- Corak diadaptasi dari ilustrasi tiap karakter untuk bentuk rig Popo. Versi Popo di folder `halo` terpisah dari file sumber.

## Pemeriksaan di repositori

Jalankan dari direktori utama dengan Blender 5.3 di PATH. Contoh berikut memeriksa tahap pertama dan membuat pratinjau frame 1, 35, dan 133.

```powershell
blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/halo_cats/render.py -- check out/halo_cats bambang belang popo
blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/halo_cats/render.py -- preview out/halo_cats bambang belang popo
```

Untuk membangun ulang, `blender/tools/halo_cats/build.py` membaca sumber `blender/characters/popo/Popo_Halo.blend`, tekstur aslinya dan profil karakter. Opsi `--replace` menimpa file Blender dan tekstur yang sudah ada. Simpan salinan suntingan terlebih dahulu. Jalankan `poses.py` sesudahnya untuk memperbarui pratinjau pose dalam file Blender. Contoh berikut menghasilkan video baru di folder keluaran terpisah.

```powershell
blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/halo_cats/build.py -- --replace belang
blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/halo_cats/poses.py -- belang
blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/halo_cats/render.py -- movie out/halo_cats/frames belang
ffmpeg -n -framerate 24 -i out/halo_cats/frames/belang/halo_%04d.png -frames:v 192 -vf "scale=out_color_matrix=bt709:flags=lanczos+accurate_rnd,format=yuv420p" -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:v libx264 -tune animation -preset fast -crf 14 -movflags +faststart out/halo_cats/Belang_Halo.mp4
```
