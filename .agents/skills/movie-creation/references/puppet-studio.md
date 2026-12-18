# Puppet Studio 2D

Untuk menyusun adegan Blender baru dengan tone pastel Halo, mulai dari [Halo Scene](../../halo-scene/SKILL.md). Pilih lokasi, warna, akting dan kamera dari brief. Tombol Scene & Video memutar MP4 hasil render. Bagian berikut menjelaskan jalur pemain Canvas.

Gunakan panduan ini ketika sedang mengerjakan repo Puppet Studio. Baca `AGENTS.md`, `README.md`, dan skema yang dipakai scene versi workspace. Sesuaikan dengan rute, aset, dan jalur render yang tersedia di versi itu.
Untuk produksi dialog Blender dengan Popo dan satu kucing Halo, gunakan [alur penyutradaraan dan uji dialog](../../character-creation/references/dialog-halo.md). Periksa [handoff Popo](../../../../blender/docs/HANDOFF_POPO_DIALOG.md) sebelum meneruskan adegan.

## Peta keputusan ke file proyek

| Keputusan | Lokasi yang diperiksa |
| --- | --- |
| Shot, background, FPS, durasi, dan QA | `rig-gambar/scenes/*.json` dengan `cuts`, `background`, `fps`, `frameCount`, dan `qaFrames` |
| Cut aktif dan kamera antar shot | `rig-gambar/engine/multi_rig.js` pada scene multi-rig |
| Cast, posisi, skala, arah, dan lintasan | `actors[]` dan `path` di scene. Evaluator jalurnya di `rig-gambar/engine/path.js` |
| Pose manual dan interpolation | `choreography.preset` bernilai `manual`, `rigPose`, `rigKeyframes`, `rig-gambar/engine/rig.js`, `rig-gambar/engine/rig_pose.js` |
| Aksi dengan preset, wajah, atau dialog | Track yang dipakai oleh scene, `rig-gambar/engine/acting.js`, evaluator rig dan ekspresi |
| Artwork pose dan kontrol editornya | `shared/characters/<id>/character-full.json`, `rig-gambar/engine/rig_pose_art.js`, `rig-gambar/studio/rig-controls.js` |
| Palette latar | `backgroundPalette` di scene, `shared/backgrounds/palettes/`, `rig-gambar/engine/assets.js`, `rig-gambar/engine/background_palette.js` |
| Tumpang tindih, efek cel, dan shadow | `actors[].depth`, `occlusionMasks`, `compositing`, dan `rig-gambar/engine/compositing.js` |
| Kilat dan trek suara adegan | `lightning.keyframes` dan `audio` di scene, `rig-gambar/engine/compositing.js`, `rig-gambar/engine/studio_player.js`, dan `rig-gambar/tools/render_chrome.mjs` |
| Inspect waktu dan Contact Sheet QA | `rig-gambar/studio/index.html`, `rig-gambar/engine/studio_player.js`, dan `rig-gambar/engine/renderer.js` |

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
cd rig-gambar && npm run qa:chrome -- --scene scenes/rig_popo_tidur.json --out "$qa_dir"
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

Contoh implementasi pada `rig-gambar/scenes/rig_popo_tidur.json`. [Demo Popo](https://studio.bbliong.io/demo-popo) · [Palet Depth Ruang Tamu](https://studio.bbliong.io/shared/backgrounds/palettes/living-room.html)

## Contoh produksi Popo terbangun karena petir

Gunakan `references/storyboards/popo_tidur_petir.md` dan gambar panelnya untuk melihat maksud tiap shot. Cocokkan panel dengan `rig-gambar/scenes/popo_tidur_petir.json`, paket karakter `shared/characters/popo/character-full.json`, dan trek stereo `rig-gambar/scenes/audio/popo_tidur_petir.m4a`. Durasi 8 detik terdiri dari 240 frame pada 30 FPS. Nilai waktu di bawah adalah contoh untuk adegan ini.

| Beat | Shot dan frame player | Hal yang dijaga |
| --- | --- | --- |
| Tidur | Wide F1–54, lalu close-up F55 | Dudukan sofa, arah hadap, dan fase napas berlanjut melewati cut. |
| Kilat | Close-up F88 mulai, F89 puncak, F96 selesai | Cahaya datang dari kanan dan menyapu karakter serta latar. Mata Popo tetap tertutup. |
| Guntur dan reaksi | Medium mulai F97. Guntur F98, telinga lebih dulu, mata terbuka F102, dada terangkat F108. | Sisakan ruang di atas kepala. Telapak depan tetap kontak saat badan bagian depan terangkat. Bagian belakang tubuh tetap bertumpu. |
| Mencari sumber dan tenang | Medium tetap. Tatapan di F145, kedipan F209, tahan sampai F240. | Sumber cahaya dan arah pandang tetap di sisi kanan. Dada turun sedikit dan Popo tetap terjaga. |

1. **Storyboard.** Pilih satu kejadian yang mendorong perubahan pose. Tunjukkan posisi tokoh terhadap set dengan shot lebar, detail yang perlu terbaca lewat close-up, dan rentang gerak lewat medium. Satu shot dapat memuat beberapa panel. Jika pengguna hanya meminta storyboard, berikan panel, timing, dan titik QA pada tahap itu.
2. **Blocking.** Adegan ini memakai `mode: "multi_rig"` dengan satu aktor. Aktor memakai `path.mode: "static"` dan `choreography.preset: "manual"` agar cut dapat berganti framing sementara posisi aktor dan waktu rig berlanjut. Gunakan palet ruang tamu yang sama di ketiga shot dan cek proporsi untuk wide serta close-up. Terapkan suasana mendung dengan `compositing.ambientColor` dan `ambientAlpha`, lalu animasikan kilat terpisah lewat `lightning.keyframes` yang diurutkan menurut `t`.
3. **Rig.** Pakai `sleepArtwork` untuk napas dan reaksi telinga, lalu `wakeArtwork` saat mata terbuka. Channel `sleep_art` dan `wake_art` memilih artwork secara diskret. `wake_rise`, `wake_gaze`, dan `wake_blink` mengatur perubahan lokal pada pose bangun. Selaraskan panggul dan telapak pada kedua sisi perpindahan artwork. Bandingkan F101 dengan F102 untuk posisi kontak, lalu F102 dengan F108 untuk memastikan kepala naik sementara telapak tetap. Gunakan `getRigArtwork` sebagai proyeksi bersama untuk render dan pin editor.
4. **Suara.** Susun ambience, cue guntur, dan ekornya pada satu trek mulai dari detik nol. Tempatkan guntur sekitar sepertiga detik setelah awal kilat agar pemicu dan respons terbaca. Isi `audio` dengan path relatif repo. Studio memulai adegan dari awal saat pengguna memilih **Putar dengan suara**. Jalur `render:chrome` menyertakan trek ini di MP4.
5. **Edit dan QA.** Impor JSON scene dengan **Impor proyek** di Editor Rig. Impor mendukung satu aktor manual dan memuat keyframe pose. Kamera, palet, dan audio tetap merujuk ke JSON adegan. Frame editor mulai dari 0, sehingga F108 di player adalah F107 di editor pada 30 FPS. Uji scrub, play/pause, dan tarik salah satu pin pada pose bangun. Periksa F54/55 dan F96/97 untuk perpindahan shot, F88/89 untuk kilat, F98–108 untuk urutan respons, lalu F209 dan F240 untuk kedipan dan pose akhir.

Jalankan dari folder `rig-gambar/`. Preview dilayani oleh `npm run preview:studio` pada `http://127.0.0.1:4175/studio/index.html?scene=scenes/popo_tidur_petir.json`. Gunakan Node 22+, Chrome/Chromium, dan FFmpeg untuk jalur render ini.

```sh
npm run sync:scenes
npm run qa:chrome -- --scene scenes/popo_tidur_petir.json
npm run render:chrome -- --scene scenes/popo_tidur_petir.json
ffprobe -v error -show_entries stream=codec_type,width,height,r_frame_rate,nb_frames,channels,duration \
  -of compact out/popo_tidur_petir/popo_tidur_petir.mp4
```

Cek contact sheet di `out/popo_tidur_petir/contact_sheet.png`. MP4 contoh harus berisi video 1920×1080, 30 FPS, 240 frame, dan audio stereo sepanjang 8 detik. Jika tersedia tautan demo, buka di browser dan verifikasi adegan serta suara dari tautan tersebut. Simpan JSON, storyboard, dan aset sumber yang dibutuhkan di Git. Hasil render di `out/` dibuat ulang dari sumber.
