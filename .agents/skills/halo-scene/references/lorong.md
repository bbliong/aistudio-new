# Varian khusus Bola di Lorong

Gunakan hanya jika pengguna memilih koreografi ini. Jalankan dari akar repo. Lihat [12 pose](../../../../blender/scenes/bola-lorong/Pose.png), [resep pagi](../assets/pagi.json), dan [resep senja](../assets/senja.json).
Pilih `pagi.json` untuk Popo dan Ido atau `senja.json` untuk Pobi dan Pobo. Salin resep ke folder kerja untuk varian. Ganti `id`, `lead` (ekspresif), `partner` (tenang), atau `palette`. Pilih dua nama berbeda dari Popo, Ido, Pobi, Pobo, Bobol. Bambang memegang bola. Pelari memakai skala 0,70 khusus adegan ini. Cek proporsi dan ekor saat mengganti pemain.

**Tanpa render atau saat RAM/GPU terbatas**, jalankan hanya `check` (mode bawaan). Serahkan resep, urutan shot dan daftar frame uji. Gunakan gambar yang sudah ada. Jangan jalankan Blender, FFmpeg, server atau pemutar. Sebutkan bahwa varian belum diperiksa secara visual.

```powershell
$s = ".agents/skills/halo-scene"
$r = "$s/assets/senja.json"
python -B "$s/scripts/make.py" $r check
```

Hanya jika tugas mencakup render, pilih satu mode yang relevan. Setiap perintah di bawah memuat Blender dan merender ulang dari resep. Untuk latar saja berhenti di `set`. Untuk uji gerak awal pilih `pose`.

```powershell
python -B "$s/scripts/make.py" $r set
python -B "$s/scripts/make.py" $r pose
python -B "$s/scripts/make.py" $r qa
python -B "$s/scripts/make.py" $r movie
```

Gunakan Python 3.10+. Untuk render, gunakan Blender 5.3. Bila alat tidak terdeteksi, isi `$env:BLENDER_BIN` atau `$env:FFMPEG_BIN` dengan path absolut executable. Saat render, skrip juga mencari FFmpeg melalui paket Python `imageio-ffmpeg`. Tanpa FFmpeg, tahap gambar tetap menyimpan PNG terpisah. `check` memeriksa resep dan keberadaan master, tanpa membuka Blender atau FFmpeg.

| Mode | Yang diperiksa |
| --- | --- |
| set | Latar kosong di frame 15, 85, 181. Garis lantai menyatu di kejauhan, kamera bebas dinding. |
| pose | Frame 44, 85, 126. Tangan bertemu bola, dua gaya lari berbeda, telapak terangkat saat lompat. |
| qa | 15 pose termasuk sebelum dan sesudah pelepasan serta kedua sisi cut. Cek kaki, kontak, mata dan siluet. |
| movie | MP4 senyap 8 detik, 720p, 24 fps, 96 pose masing-masing dua frame. Blender menyimpan 192 frame penuh. |

Setiap render mencetak folder unik di `out/halo-scene/` berisi salinan resep, Blender, PNG dan bila tersedia `Pose.png`. Penomoran PNG mulai nol sesuai urutan frame yang dicetak. Simpan suntingan manual pada salinan tersendiri. Untuk menyerahkan hasil, ikuti [publikasi lokal dan diagnosis](acting.md#penyerahan).
