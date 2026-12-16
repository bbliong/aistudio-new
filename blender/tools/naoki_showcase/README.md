# Naoki di showcase

Jalankan dari akar repositori dengan Blender 5.3.

```sh
blender -b --factory-startup --python-exit-code 1 -P blender/tools/naoki_showcase/build.py
cd rig-gambar
node --test test/showcase.test.mjs
```

Generator membaca hierarki 31 tulang dan Dance dari `naoki_2d.glb`, serta 76 klip dari `shared/animations/halo_clips_all.glb`. Ia menulis `shared/characters/naoki/naoki_showcase.glb` beserta `naoki_showcase_meta.json`. Master Blender, Dance sumber, dan aset kucing tetap utuh. Skala kanon 0,68 disimpan di metadata. Kamera solo menormalkan framing seperti pada Halo.

## Bentuk dan gerak

Acuan ada di `references/naoki/naoki-bluey-sheet.webp`. Model memakai permukaan 3D berkulit dengan material unlit. Potongan poni menyatu dalam satu warna. Hidung kecil, lengkung telinga, blush, mulut dan bidang mata mengikuti kepala. Posisi sendi memakai satuan sheet, Y ke atas dan Z ke kamera, lalu dibagi 400 saat ekspor. Pose bind memakai sumbu lokal sejajar dunia. Posisi global sendi sumber menentukan arah tulang, sedangkan panjang ruas dan posisi bahu berasal dari proporsi anak. Kunci rotasi lokal juga mencakup leher.

| Nomor katalog | Adaptasi untuk Naoki |
| --- | --- |
| 1–8 · Studi | Arah tunjuk, dua telapak yang saling mengusap, ayunan dan gestur presentasi memakai jangkauan lengan pendek. |
| 9–14 · Fisik | Lutut menekuk saat ambil dan mendarat. Tangan menjaga benda atau pasangan imajiner di bawah dagu. Empat kaki beralih ke merangkak, duduk bertumpu lutut, lalu rebah. |
| 15–18 · Kucing | Bangun dari tengkurap, menguap sambil meregangkan tangan, mengusap pipi tanpa menjilat, lalu menerjang pendek dari lutut. Perubahan berat badan, kepala dan tangan menggantikan aksen telinga dan ekor. |
| 19–36 · Lokomosi | Pertahankan tempo dan arah sumber. Ayunan lengan melawan langkah. Beri ruang pada pose bintang dan tangan tinggi. Saat merangkak, lutut tertekuk, punggung kaki mengarah ke belakang dan telapak menghadap lantai. |
| 37–49 · Benda | Atur ulang pusat lintasan dan ketinggian tumpuan bola. Kurangi tekukan pinggang ketika mengintip atau menyandarkan pipi. Tangan menggenggam saat membawa. |
| 50–63 · Interaksi | Pertahankan giliran, level pandang dan waktu pelukan. Batasi tinggi tangan saat menggendong. Gerakan mengangkat diterjemahkan menjadi peragaan anak dengan pasangan imajiner. |
| 64–71 · Akting | Tatapan mengikuti arah, tangan mendekati pipi saat memohon dan bergantian saat mengajak. Panggul tetap rendah saat menjawab sambil duduk. |

Seperti viewer solo Halo, klip bertanda properti dan partner memperagakan kontak secara pantomim. Bola, kursi, tangga dan partner tidak dimuat. Lompatan dan tumpuan tinggi dapat berada di atas bayangan lantai.

## Wajah dan playback

Nama aksi mengikuti manifest untuk menjaga pilihan ketika berganti karakter. Viewer memilih satu klip lokal Naoki. Tombol Dance memutar retarget 192 frame pada model flat. Viewer menggabungkan pose badan dengan `evaluateExtremeWebState` dan `naokiPerformance` saat runtime. Lima ekspresi memakai fase sebelum, puncak dan pulih. Pemutar GLB umum hanya memutar kerangka tanpa kontrol wajah interaktif tersebut.

Ada **20 morph mulut**, termasuk **10 viseme bahasa Indonesia** yang dipakai pembaca teks, dua bukaan rahang dan delapan bentuk emosi. Kontur, rongga, gigi dan lidah berbagi nama target. Jari memakai empat morph tangan, tanpa tulang jari tambahan. Uji dengan tab Gerakan, Bicara & Rig dan Ekstrem, lalu putar kamera untuk memeriksa profil dan tumpuan.
