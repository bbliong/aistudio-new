# Shot 07 · Jeruk Jujur

**Naskah dan storyboard produksi · 9,8 detik · 30 fps · 16:9**

**EXT. KEBUN — SIANG.** Tujuh teman duduk di balik meja piknik. Oren ingin Ido percaya bahwa dia tahu mana jeruk yang manis. Ido punya roti di tangan dan belum mencicipi jeruk sedikit pun.

### Naskah

Oren melihat irisan hijau di tangannya, lalu mencuri pandang ke Ido. Dada maju sedikit.

**OREN** *(mantap)* — Pasti manis.

Oren menggigit. Sejenak ia diam. Matanya membesar, dagunya tertarik ke belakang. Ia menyipit dan menelan. Ido baru saja hendak makan. Tangannya turun saat melihat Oren memaksakan senyum.

**OREN** *(mencoba mengulang dengan nada yang sama)* — Ma… manis.

Ido memiringkan kepala. Ia ikut mengerutkan muka sambil melirik rotinya sendiri.

**IDO** *(heran pada dirinya sendiri)* — Aku aja ikut asem.

Oren melirik Ido. Setengah ketukan malu, lalu ia yang pertama tertawa. Bahu Bambang menyusul, baru teman-teman lainnya. Saat semua masih tertawa, Oren pelan-pelan menyembunyikan jeruknya di bawah bibir meja.

### Storyboard

| Waktu | Kamera dan komposisi | Aksi yang harus terbaca | Suara dan tempo |
| --- | --- | --- | --- |
| 0,00–0,80 | Lebar, tujuh teman. Ido di kiri Oren. | Makanan sudah di tangan. Oren menimbang irisan hijau dan mengangkat dagu. | Suasana kebun. Beri waktu menemukan Oren. |
| 0,80–2,80 | Medium berdua. Ido dan Oren saling menghadap. | Oren membusungkan dada, melirik Ido, lalu membawa jeruk ke mulut. Ido ikut mengangkat rotinya. | “Pasti manis.” Sisakan ruang antara kata terakhir dan gigitan. |
| 2,80–4,10 | Dekat pada Oren. Jeruk dan kedua mata masuk bingkai. | Mata Oren membulat, bahu menyusul mundur, lalu mata mengerut. Tahan wajahnya agar penonton sempat ikut merasa asam. | Bunyi gigitan pendek. Jeda tanpa dialog. |
| 4,10–5,65 | Tetap dekat. Kamera menahan Oren di posisi semula. | Ia menata senyum untuk Ido. Dagu masih tertarik ketika ia mencoba meyakinkannya. | “Ma… manis.” Suku kata pertama tersangkut. |
| 5,65–8,05 | Pindah ke Ido dengan Oren di tepi kanan. | Ido melihat Oren dulu, baru ikut mengerutkan muka. Ia memandang roti di tangannya, heran sendiri. | “Aku aja ikut asem.” Beri ruang untuk tatapan sesudah kalimat. |
| 8,05–9,80 | Kembali lebar, meja dan ketujuh teman terlihat. | Oren tertawa duluan. Tawa menjalar dengan selisih beberapa frame. Oren melorot dan jeruknya hilang di balik meja. | Aksen ringan saat jeruk menghilang. Akhiri pada pose yang terbaca. |

![Enam panel kamera dengan waktu, pose kunci, dan dialog](shot07_jeruk_jujur.jpg)

### Catatan untuk animator berikutnya

- Sumber adegan ada di `scenes/shot07_eat_together.json`. Oren memakai `characters/bobol/character-full.json`. Cupi, Ido, Bambang, Poncat, Ireng, dan Belang masing-masing memakai `character-full.json` di folder mereka.
- Pertahankan sumbu pandang Ido–Oren di semua potongan. Gerakkan mata sebelum dada dan beri jeda setelah kontak jeruk dengan mulut. Reaksi yang serempak akan membocorkan lelucon sebelum Ido bicara.
- Jeruk mengikuti tulang tangan dekat melalui aksesori `lime_wedge`. Jadwal `eats` mengatur kontak dan bekas gigitan. Poligon meja menutup badan serta properti saat Oren merendah.
- Untuk revisi waktu, selaraskan `cuts`, `transcript`, `expressions`, dan `qaFrames`. Periksa kontak pada gigitan, perubahan siluet Oren, arah tatapan Ido, serta frame penutup sebelum ekspor.
- Master suara stereo ada di [shot07_jeruk_jujur.wav](audio/shot07_jeruk_jujur.wav). Dialog Indonesia disintesis lokal dengan Piper `id_ID-news_tts-medium`. Pisahkan “Ma” dan “manis” dengan jeda ketika mengisi ulang suara. Kicau kebun, gigitan dan petikan pendek dibuat khusus untuk adegan ini.
- Render adegan dari frame 1 sampai 294. Gabungkan hasil render bisu, master suara, dan [takarir Indonesia](shot07_jeruk_jujur.srt) dengan perintah berikut dari akar proyek.

```sh
ffmpeg -i out/shot07_jeruk_jujur/shot07_eat_together.mp4 -i storyboards/audio/shot07_jeruk_jujur.wav -i storyboards/shot07_jeruk_jujur.srt -map 0:v -map 1:a -map 2:s -c:v copy -c:a aac -b:a 192k -c:s mov_text -metadata:s:a:0 language=ind -metadata:s:s:0 language=ind -disposition:s:0 0 -movflags +faststart out/shot07_jeruk_jujur/Jeruk_Jujur.mp4
```
