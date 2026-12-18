# Bola di Lorong

Adegan tanpa dialog atau audio, 8 detik, 1280 × 720. Buka `Bola_Lorong.blend`
untuk mengedit gerak atau pilih **Scene & Video → Bola di Lorong** di
Puppet Studio. Putar `Bola_Lorong.mp4` untuk melihat warna hasil render Cycles.
File Blender menyimpan gerak pada setiap frame di 24 fps. Video menahan setiap
pose selama dua frame agar gerak terbaca seperti animasi gambar tangan.

| Frame Blender | Kamera | Aksi dan titik perhatian |
| --- | --- | --- |
| 1–25 | Samping | Bambang mengangkat bola dan bertumpu pada satu kaki. Anak-anak mengalihkan tatapan. |
| 26–52 | Samping mengikuti anak | Popo berangkat dua frame lebih dulu. Bambang membungkuk dan melepas bola pada frame 44. |
| 53–109 | Depan, kamera mundur | Popo mengayun lengan lebar. Ido menahan tangan dekat dada. Mereka memejam, lalu Ido membuka mata di frame 75 dan Popo di 82. |
| 110–135 | Depan melebar | Lutut menekuk. Popo dan Ido melompat ke sisi berbeda, berpuncak di 126 dan 128. |
| 136–192 | Tiga perempat | Bola lewat. Popo berhenti lebih dahulu, Ido menyusul. Mereka saling pandang. |

Di `Pose.png`, urutan kiri ke kanan per baris adalah 15, 43, 51 / 63, 75,
85 / 109, 115, 125 / 137, 161, 183. Di Blender, pilih armature di koleksi
masing-masing untuk mengedit Action `AN_<Nama>_BolaLorong`. Posisi sepanjang
lorong ada di induk armature. Master karakter tetap terpisah.

## Render ulang

Jalankan dari akar repositori dengan Blender 5.3 dan FFmpeg di PATH.
Generator menimpa file adegan. Simpan salinan dulu jika sudah mengedit manual.
Untuk membuat file Blender saja, hilangkan `-- --preview`. Gunakan `-- --qa`
untuk memeriksa frame pilihan di `out/bola-lorong`.

```powershell
blender -b --factory-startup --python-exit-code 1 -P blender/tools/halo_cats/bola_lorong.py -- --preview
ffmpeg -y -framerate 12 -i out/bola-lorong/full/f%03d.png -c:v libx264 -preset fast -crf 16 -pix_fmt yuv420p -movflags +faststart -r 24 blender/scenes/bola-lorong/Bola_Lorong.mp4
ffmpeg -y -framerate 12 -i out/bola-lorong/full/f%03d.png -vf "select='eq(n,7)+eq(n,21)+eq(n,25)+eq(n,31)+eq(n,37)+eq(n,42)+eq(n,54)+eq(n,57)+eq(n,62)+eq(n,68)+eq(n,80)+eq(n,91)',scale=448:252,tile=3x4:padding=3:margin=3:color=white" -frames:v 1 blender/scenes/bola-lorong/Pose.png
```
