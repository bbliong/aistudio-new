# Puppet Studio 2D

Gunakan panduan ini ketika sedang mengerjakan repo Puppet Studio. Baca `AGENTS.md`, `README.md`, dan skema yang dipakai scene versi workspace. Sesuaikan dengan rute, aset, dan jalur render yang tersedia di versi itu.

## Peta keputusan ke file proyek

| Keputusan | Lokasi yang diperiksa |
| --- | --- |
| Shot, background, FPS, durasi, dan QA | `scenes/*.json` dengan `cuts`, `background`, `fps`, `frameCount`, dan `qaFrames` |
| Cut aktif dan kamera antar shot | `engine/multi_rig.js` pada scene multi-rig |
| Cast, posisi, skala, arah, dan lintasan | `actors[]` dan `path` di scene. Evaluator jalurnya di `engine/path.js` |
| Pose manual dan interpolation | `choreography.preset` bernilai `manual`, `rigPose`, `rigKeyframes`, `engine/rig.js`, `engine/rig_pose.js` |
| Aksi dengan preset, wajah, atau dialog | Track yang dipakai oleh scene, `engine/acting.js`, evaluator rig dan ekspresi |
| Artwork pose dan kontrol editornya | `characters/<id>/character-full.json`, `engine/rig_pose_art.js`, `studio/rig-controls.js` |
| Palette latar | `backgroundPalette` di scene, `backgrounds/palettes/`, `engine/assets.js`, `engine/background_palette.js` |
| Tumpang tindih, efek cel, dan shadow | `actors[].depth`, `occlusionMasks`, `compositing`, dan `engine/compositing.js` |
| Inspect waktu dan Contact Sheet QA | `studio/index.html`, `engine/studio_player.js`, dan `engine/renderer.js` |

## Authoring scene

- Pilih pack karakter yang sudah dikalibrasi dan proporsi kanon proyek. Gunakan override per aktor atau per shot jika framing dan set membutuhkan kalibrasi berbeda.
- Catat shot list lebih dahulu. Tulis cut, kamera, gerak, dan layering ke data scene. Gunakan konfigurasi warna yang sama pada cut yang berbagi set dan pencahayaan.
- Pakai waktu scene untuk `cuts[].start` dan `end` pada evaluator multi-rig yang ada. Dalam cut, keyframe kamera dapat memakai waktu scene yang sama. Verifikasi cut aktif di kedua sisi batas dan cek area kamera masih berada dalam sumber gambar pada seluruh lintasan.
- Pada rig manual, tetapkan pose dasar dan periksa bagaimana keyframe parsial mewarisi nilai. Dalam evaluator saat ini, channel yang absen pada sebuah key kembali ke `rigPose` untuk key itu. Tulis channel yang perlu bertahan pada key berdekatan atau gunakan track yang didukung. Gunakan satu referensi waktu untuk animasi yang berlanjut melintasi cut.
- Untuk pose yang memakai gambar tidur khusus, jaga keterikatan artwork ke rig dan kontrol visual. Cek bahwa napas, telinga, dan telapak bisa berubah secara lokal. Tumpuan, kepala saat bertumpu, serta ekspresi dapat tetap pada state yang sudah direncanakan.
- Jika dialog memang bagian scene, selaraskan transkrip dan audio dengan waktu ujaran, ID aktor, dan cut. Cek gaze, reaksi, dan mulut di awal serta akhir cue.
- Saat karakter lewat di belakang elemen set, tempatkan mask pada tepi yang terlihat dan baca ulang urutan kedalaman pada jalur render yang sebenarnya.
- Ketika memperpanjang scene atau mengubah FPS, hitung ulang jumlah frame, cut, dan frame QA. Perbarui daftar scene melalui mekanisme repo bila scene tampil di pemilih. Di versi ini, `npm run sync:scenes` memperbarui manifest dari JSON scene.

## Waktu, preview, dan verifikasi

- Player saat ini memakai frame pertama bernomor 1. Waktu frame `f` adalah `(f - 1) / fps`. Pada 30 FPS, cut di detik 1,8 dimulai pada frame 55. Frame 54 menampilkan shot sebelumnya.
- Buka scene di browser dengan player normal agar jalur pemutaran, scrubbing, asset loading, dan UI teruji. Untuk QA headless, pakai jalur `studio/index.html?headless=1&scene=<path-scene>` yang didukung di versi ini.
- API runtime yang dapat diperiksa di player saat ini mencakup `window.studioReady`, `window.getSceneMeta()`, `window.getFrameDataUrl(t)`, dan `window.buildContactSheet(frames, cols)`. Waktu `getFrameDataUrl` memakai detik, sementara Contact Sheet menerima daftar nomor frame.
- Gunakan Contact Sheet QA di player atau skrip render dari repo. Jika Chrome headless dan skrip tersedia, jalankan dari root proyek dengan folder sementara untuk QA. Pilih Chrome yang kompatibel dengan opsi `--chrome` jika deteksi otomatis memilih binary yang berbeda.

```sh
qa_dir="$(mktemp -d)"
npm run qa:chrome -- --scene scenes/rig_popo_tidur.json --out "$qa_dir"
```

- Miliki satu atau lebih frame QA per cut, kedua sisi transisi penting, puncak gerak sekunder, bagian referensi yang menentukan grounding, dan frame akhir.
- Untuk perbaikan akting, bandingkan fase dalam cut yang kameranya sama. Bila alat memungkinkan, ukur pergeseran titik mesh target dan titik kontak secara terpisah.
- Jalankan verifikasi yang diminta oleh `AGENTS.md`. Jika tugas mencakup demo publik, verifikasi dari URL publik dengan scene yang diharapkan, aset yang lengkap, dan playback yang berjalan. Status HTTP dari dokumen saja perlu dilengkapi dengan pemeriksaan player.

## Contoh yang sudah dirender

**Adegan** Popo tidur di sofa selama 7,2 detik pada 30 FPS. Tujuannya menunjukkan rasa nyaman dengan siluet rebahan yang bertumpu, napas yang terlokalisasi, dan dua gerak kecil yang waktunya berbeda.

| Shot | Waktu | Aksi, kamera, dan kontinuitas | Frame contoh |
| --- | --- | --- | --- |
| Shot lebar | 0–1,8 detik | Tahan geografi sofa dan meja. Popo menetap pada satu dudukan. Napas sudah berlangsung. | 1, 34, 54 |
| Shot dekat | 1,8–7,2 detik | Ganti framing dengan arah tubuh yang sama dan kamera tetap. Lanjutkan napas, tampilkan kedut telinga sekitar 2,7 detik, lalu telapak depan melipat dan rileks sekitar 4,8 detik. | 55, 82, 91, 144, 163, 216 |

- Pose dasar memiliki badan rebah dan mata tertutup. Area punggung naik kecil, sementara area kontak sofa diredam. Sekali telinga bergerak cepat, lalu settle. Telapak berubah pada beat berikutnya.
- Di shot lebar, cek proporsi tubuh terhadap sofa. Di shot dekat, cek bahwa telinga dan telapak terbaca, garis wajah bersih, dan bayangan tetap di dudukan.
- Audit perubahan warna melalui palet OKLCH latar jauh, tengah, dekat, dan bayangan. Terapkan warna sesuai material dan level, lalu cek hubungan Popo dengan set pada wide serta close.
- Ukuran shot, waktu, skala, dan amplitudo di tabel ini berasal dari shot Popo. Pilih nilainya lagi sesuai brief dan aset setiap adegan.

Contoh implementasi pada `scenes/rig_popo_tidur.json`. [Demo Popo](https://studio.bbliong.io/demo-popo) · [Palet Depth Ruang Tamu](https://studio.bbliong.io/backgrounds/palettes/living-room.html)
