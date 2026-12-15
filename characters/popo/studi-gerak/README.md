# Studi gerak Popo

[Putar MP4](Popo_Studi.mp4) · [Buka Blender](Popo_Studi.blend) · [Katalog sumber](../../../docs/bluey-reference/gerak-65/README.md)

Delapan gerakan solo, 406 frame pada 24 fps, tanpa suara. Setiap potongan dimulai langsung pada pose studi berikutnya. Gerak tangan, mimik, tumpuan dan ekor dikunci manual pada rig Popo Expressive. Adegan, lawan main dan benda di klip sumber tidak ikut dirender.

| ID klip | Frame sumber (25 fps) | Timeline Popo (24 fps) | Yang perlu dilihat |
| --- | --- | --- | --- |
| 47 | 68–96 | 1–28 | Melangkah, menunjuk lalu menarik tangan |
| 44 | 44–76 | 29–60 | Menunduk, membuka telapak lalu mengusap kedua tangan |
| 12 | 30–52 | 61–82 | Mengganti kaki penyangga, membuka mata sambil menahan pose |
| 25 | 10–31 | 83–103 | Melirik sebelum kepala berputar dan kaki menyilang |
| 06 | 16–56 | 104–142 | Bergoyang, menurunkan siku dan melirik ke samping |
| 46 | 42–84 | 143–183 | Melunakkan bahu dan menundukkan pandangan |
| 43 | 75–194 | 184–298 | Merapatkan tangan, merentangkannya lalu menjelaskan dengan satu tangan |
| 49 | 12–123 | 299–406 | Mempertahankan telapak terbuka sambil berganti arah pandang |

## Memutar dan mengedit

Di Blender 5.3, buka `Popo_Studi.blend` lalu tekan Spasi. Jika kamera belum aktif, tekan Numpad 0. Di Timeline, gunakan marker bernomor sesuai ID di atas. Untuk mengulang satu gerak, atur Start dan End ke rentang Popo. Pilih `ARM_Popo` di NLA Editor lalu pilih strip `AN_Popo_…` dan tekan Tab untuk menyunting Action. Simpan hasilnya dengan nama lain sebelum membuat ulang file studi.

Untuk membandingkan gerak dengan referensi di komputer ini, buka `out/gerak65/index.html` dari folder proyek. Pilih **Hanya yang ada Popo**, lalu **Putar**. Klik satu pose untuk menjeda kedua video. Dengan tombol −1 dan +1, tiap langkah mengikuti satu frame sumber. Sesekali dua frame sumber mengacu ke satu frame Popo akibat perbedaan fps.

## Membuat ulang dari folder utama proyek

Perlu Blender 5.3, FFmpeg dan Python. Perintah pertama membuat ulang file studi dan [peta waktu](studi.json) dari rig asli. Perintah kedua memeriksa semua frame dan merender PNG. Tambahkan `--check` setelah `--` untuk pemeriksaan saja atau `--qa` untuk 40 sampel kecil. Gunakan hasil render penuh untuk membuat MP4.

```powershell
$blender = 'C:/Program Files/Blender Foundation/Blender 5.3/blender.exe'
$script = 'tools/halo_cats/build_studies.py'
$out = 'characters/popo/studi-gerak'
& $blender -b --factory-startup --disable-autoexec --python-exit-code 1 characters/popo/bluey-motion/Popo_Bluey_Expressive.blend -P $script -- --build
& $blender -b --factory-startup --disable-autoexec --python-exit-code 1 "$out/Popo_Studi.blend" -P $script --
$length = (Get-Content "$out/studi.json" -Raw | ConvertFrom-Json).studies[-1].end
ffmpeg -y -framerate 24 -start_number 1 -i out/gerak65/render/full/popo_%03d.png -frames:v $length -c:v libx264 -crf 15 -g 1 -pix_fmt yuv420p -movflags +faststart -an "$out/Popo_Studi.mp4"
python tools/studi_gerak.py --cek --html
```
