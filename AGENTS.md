# AGENTS.md — Puppet Studio 2D Universal AI Engineering & Animation Rules

This file is the **single source of truth** for every AI coding agent (Gemini, Claude, Codex, Cursor, Windsurf, Copilot, and Muse Connect Studio agents) working in this repository.

Read this file **before** creating or modifying any scene, character, accessory, or engine module.

**Film 3D Rumah Halo** — Mulai dari [aturan film Rumah Halo](docs/animation-production/MOVIE_DIRECTING_STANDARD.md#acuan-wajib-film-3d-rumah-halo). Pengguna menyetujui **Perang Kue r248** sebagai contoh penerapan **Gendong Bayi r244**. Gunakan `halo-movie-player.js`, pembuka Rumah Halo 0–5 detik dan profil seri `bluey01`. Cek aset yang tersedia sebelum membuat properti. Ketentuan ini khusus seri film tersebut. Pertahankan aset showcase dan alur Canvas untuk proyek masing-masing.

## Estafet produksi animasi · mulai di sini

Ketika pengguna meminta **“lanjut”, “lanjutkan”, “continue”, “resume” atau “lanjut dari checkpoint”** untuk produksi ini, baca checkpoint di bawah, [urutan kerja](docs/animation-production/RELAY.md) dan aturan yang relevan di file ini. Teruskan langkah pertama yang belum terbukti selesai. Jangan meminta riwayat chat, mengulang seluruh rencana, atau menunggu agen tertentu. Permintaan spesifik lain tetap mengikuti maksud pengguna.

**Satu agen aktif pada satu waktu di folder proyek yang sama.** Codex, Antigravity (AGY) dan agen pengganti dapat mengerjakan semua tahap. Jangan membagi sesi secara paralel. Blok di bawah adalah satu-satunya status aktif produksi ini. Berkas `.agent-handoff/` berisi riwayat pekerjaan lama.

<!-- ANIMATION-CHECKPOINT:START -->
### Revisi 260 READY Codex 2026-12-26 23:59 WIB
- Perang Kue. production/reviews/perang-kue/r260/Perang-Kue-ElevenLabs.mp4 78 detik AAC stereo. mix-perang-dialog.mjs --mouths-only menghasilkan r256/mouths.json dari 13 rekaman tanpa sintesis ulang. perang-kue-pose.js memakai energi dan waktu huruf. Tinjauan mouth.jpg dan detail.jpg. Aturan aksi dan lip-sync di bagian 0. Berikutnya tinjau sinkronisasi saat diputar normal.
- Sebelumnya 258 READY Codex 2026-12-26 23:53 WIB
- Perang Kue. production/reviews/perang-kue/r258/Perang-Kue-ElevenLabs.mp4, final.jpg. Audio r256 utuh, 78 detik, 26 shot berurutan teruji. perang-kue-action.js mengatur 9 lemparan dari telapak dan sudut kamera. Tatapan, aksen kata, IK lempar, langkah dan kedip memakai waktu rekaman. 20 sampel preview dan 12 sampel MP4 ditinjau. Berikutnya tinjau kontak cepat detik 60–64 pada kecepatan normal.
- Riwayat 256 READY Codex 2026-12-26 23:45 WIB
- Perang Kue. production/reviews/perang-kue/r256/Perang-Kue-ElevenLabs.mp4 dan preview 78 detik 1872 frame. Eleven v3 13 take baru diarahkan per emosi, 1×, 338 kredit. Jeda 30,41–31,73 terukur, check.jpg diperiksa. Berikutnya dengarkan intonasi bersama pengguna. Pertahankan cache r256.
- Sebelumnya 254 · READY · 2026-12-26T22:40:42+07:00 · Codex
- Perang Kue. production/reviews/perang-kue/r254/Perang-Kue-ElevenLabs.mp4 dan preview 50 detik. perang-kue-clock.mjs menyelaraskan shot, aksi, efek dan dialog. 13 rekaman r251 diputar 1× tanpa sintesis ulang. Sintesis lama 1,15× kecuali tawa bersama, default baru 1×. Verifikasi 1200 frame, check.jpg, jeda 19,50–20,62. Berikutnya tinjau tempo lewat pendengaran sebelum membuat rekaman baru.
- Perang Kue. API langsung Node dari .env root HTTP 200 Bobol, Cupi, Ireng. voice-perang-kue.mjs dan mix-perang-dialog.mjs menghasilkan 13 rekaman untuk 11 dialog. Preview memakai timing.json dan dialog.m4a, ?dub=0 untuk versi lama. production/reviews/perang-kue/r251/Perang-Kue-ElevenLabs.mp4 terverifikasi 38 detik, 912 frame, AAC stereo, jeda 14.45–15.266. Berikutnya dengarkan tempo dialog bersama pengguna sebelum regenerasi.
### Revisi 250 · READY · 2026-12-26T21:31:04+07:00 · Codex
- Pengguna menyetujui gaya Perang Kue r248. AGENTS.md dan docs/animation-production/MOVIE_DIRECTING_STANDARD.md memuat acuan r244/r248, asal properti, pemilihan rig, kamera, kontak, tatapan dan pemeriksaan film berikutnya. Tidak mengubah film atau suara. 11 tautan lokal valid, tiga profil sesuai, 24 sampel mencakup 18 shot. Blender 69/69, movie 22/22, lint dan build lulus. Showcase 146/147, test/production-opsi-b.test.mjs:63 mengharapkan ID Arthur lama dari personas.json sementara registry memakai ID Bambang terbaru dari pengguna. Berikutnya pisahkan verifikasi suara historis r244 dari registry aktif saat menangani audio. Belum commit.

### Revisi 248 · READY · 2026-12-26T21:26:46+07:00 · Codex
- Perang Kue · revisi visual mengikuti Gendong Bayi r244. project/showcase/tools/production/perang-kue.html, perang-kue.js, perang-kue-pose.js, perang-kue.json, mix-perang-kue.mjs dan perang-kue.m4a. Bobol, Cupi dan Ireng bluey01 dari production/reviews/kungfu-bluey. Kedua cerita memakai halo-movie-player.js, kamera Rumah Halo r244 0–5 detik, cahaya, set, lensa, tatapan, kelopak dan IK bersama. Aturan di docs/animation-production/MOVIE_DIRECTING_STANDARD.md dan rujukan di dua panduan pembuatan film. Chrome putar 38 detik, 18/18 shot. Bukti production/reviews/perang-kue/r246/ berisi Perang-Kue.mp4 1280×720 24 fps H.264 AAC 912 frame, shot-list.md, playback.json, acuan.png, shots.png (24 waktu) dan cuts.png (36 batas shot) ditinjau. Audio pagi dan efek, musik berhenti 14,45–15,25, 11 dialog masih teks dan gerak mulut tanpa rekaman. Belum commit. Berikutnya tinjau bersama pengguna di /tools/production/perang-kue.html?v=248 terutama 13,45–23,5. Pekerjaan sulih suara Gendong r244 terpisah.

### Revisi 245 · SUPERSEDED · 2026-12-26T20:51:17+07:00 · Codex
- Tiket scene perang kue · Oren=Bobol r003, Mochi=Cupi r003, Kuro=Ireng r003. Ikuti storyboard 6 panel durasi 38 dtk, lokasi dapur 3D world Halo, comedic freeze 0,8 dtk di P3, push-in P4, wide chaos P5, payoff P6. Target: `project/showcase/tools/production/perang-kue.html`, `.js`, `.json` dan bukti preview di `production/reviews/perang-kue/`. Baru dimulai; belum ada implementasi atau uji. Langkah berikut: buat viewer tiga karakter 3D dengan props dan shot timing, lalu uji playback dan frame penting.

### Revisi 244 · BLOCKED · 2026-12-26T19:38:03 · Codex
- Flow ElevenLabs tJEAbyLonsF5hFJjkV5x, 9/10 dialog selesai. Hanya dialog 10 Poncat Kak Ceria di voices/dialog-r243.json belum diproses (layanan gratis sibuk, tidak ditagih). Jangan ulangi 1–9. production/reviews/gendong-bayi-bluey/r244/takes.json dan takes/, timing.json dan dialog.m4a via project/showcase/tools/production/mix-gendong.mjs. gendong-bayi-bluey.html?dub=244 sinkron per kata. Gendong-Bayi-9-dialog.mp4 38s 912 frame. 147+22 tes dan lint lulus sebelum tambahan 8–9. Selanjutnya buat hanya kalimat terakhir, tambah pilihan take ke mixer, uji dan render ulang. Belum commit.

### Revisi 243 · BLOCKED · 2026-12-26T19:25:14 · Codex
- Pilihan pengguna tersimpan di production/registry/personalities.json (elevenLabs.name dan voiceId). Bambang — Arthur, Ireng — Cikal Bakal, Poncat — Kak Ceria. gendong-suara.html?v=243 default sesuai pilihan di Chrome profil baru, ganti dan reload lulus. test/production-opsi-b.test.mjs 8/8. 10 dialog dan waktu di production/reviews/gendong-bayi-bluey/voices/dialog-r243.json. MP4 belum diubah. Belum commit.
- creative_create_flow gagal insufficient_scope. Menunggu OAuth flows,text_to_speech,voice_generation pada login ElevenLabs. Sesudah izin, cek koneksi lalu buat satu flow dan estimasi creative_generate_speech untuk 10 dialog. Belum ada panggilan berbayar untuk r243. Ikuti needs_confirmation sebelum membuat audio. Berikutnya sinkronkan ke r240 38 detik.

### Revisi 242 · READY · 2026-12-26T19:12:25 · Codex
- Ketetapan usia kucing Halo di production/registry/personalities.json — hanya Bambang dan Cupi dewasa, 9 lainnya anak kecil. ageGroup dan voiceDirection per kucing. Gender, gerak, model dan Naoki tetap. project/showcase/tools/production/gendong-suara.html?v=242 membaca profil, menyaring pilihan sesuai usia peran di production/reviews/gendong-bayi-bluey/voices/personas.json. Kandidat katalog ElevenLabs untuk Ireng dan Poncat diganti dengan suara pengisi peran bernada lebih ringan. Belum suara final anak atau terpasang ke film. Chrome 15 sampel termasuk arsip bisa diputar, 9 anak + 2 dewasa, lebar 360, pilihan bertahan saat dimuat ulang. 146 showcase termasuk tes usia production-opsi-b.test.mjs dan 22 movie lulus. Belum commit. Selanjutnya dengarkan pilihan pengguna sebelum sulih suara.

### Revisi 241 · READY · 2026-12-26T19:08:07 · Codex
- MCP ElevenLabs terhubung via OAuth. Persona memakai production/registry/personalities.json langsung, tanpa desain gambar. project/showcase/tools/production/gendong-suara.html dan production/reviews/gendong-bayi-bluey/voices/personas.json menyediakan 3 pilihan katalog Indonesia tiap karakter (Bambang, Ireng, Poncat). 6 MP3 awal dari dialog Bambang dan Ireng tersimpan terpisah. Voice Design Poncat diblokir ElevenLabs, jangan ulangi. Chrome memutar 15/15 sampel, pilihan lokal bertahan saat reload, lebar 360 tanpa overflow. Belum simpan suara ke akun atau mengubah film r240. Belum commit. Berikutnya tinjau pilihan pengguna dan kaitkan voice_id terpilih dengan dialog.

### Revisi 240 · READY · 2026-12-26T17:49:49 · Codex
- Gendong Bayi. project/showcase/tools/production/gendong-lids.js dan gendong-bayi-pose-bluey.js memakai 26 dari 115 ekspresi katalog Bluey Poncat pada 36 momen. Hanya kelopak, kamera dan tracking r238 tetap. Koreksi kelopak saat wink dan lompat, cegah kedip ganda. Chrome 13/13 shot, seek beda maks 1/255. 145 showcase termasuk test/gendong-lids.test.mjs, 22 movie, 69 Blender, lint dan build lulus. production/reviews/gendong-bayi-bluey/r240/Gendong-Bayi-r240.mp4 H.264 AAC 720p 24fps 912 frame, 15 sampel shots.jpg diperiksa. Belum commit. Berikutnya tinjauan pengguna gendong-bayi-bluey.html?t=16.2&autoplay=1&v=240 pada detik 17–21 dan 32–37.

### Revisi 239 · SUPERSEDED · 2026-12-26T17:38:13 · Codex
- Mikroekspresi kelopak Gendong Bayi, pertahankan kamera dan tracking r238. Uji 16 variasi morph parsial memotong sudut mata. Solusi tepi kelopak di material 3D mata mengikuti skinned mesh dengan warna EyeLids. Cek visual 18 sampel Chrome termasuk 23.18/23.54 dan 27.51. Pengguna memperjelas harus pakai katalog ekspresi Bluey. r239 dibatalkan, ganti langsung dengan evaluateBlueyPopoScene di r240.

### Revisi 238 · READY · 2026-12-26T17:21:39 · Codex
- Gendong bayi, project/showcase/tools/production/gendong-gaze.js + gendong-bayi-{bluey,pose-bluey,stage-bluey}.js. Tracking pupil UV independen berdasar posisi 3D mata, spons, mainan dan cue dialog. Kepala menyusul. Plafon dan lantai atas berimpit pada ray 6.63416, lantai atas disembunyikan lokal. Jarak meja dan waktu mundur disetel. Audit mesh Bambang 155 frame (451–605) nol vertex dalam papan. Chrome 13/13 shot, seek 13→32→13 variasi kanal maks 1/255. 142 showcase termasuk 3 test/gendong-gaze.test.mjs, 22 movie, 69 Blender, lint, build lulus. production/reviews/gendong-bayi-bluey/r238/Gendong-Bayi-r238.mp4 H.264 AAC 720p 24fps 912 frame, 15 sampel shots.jpg diperiksa. Preview gendong-bayi-bluey.html?autoplay=1&v=238. Belum commit. Selanjutnya tinjau pengguna detik 18.5–31.

### Revisi 237 · READY · 2026-12-26T17:00:59 · Codex
- Gendong bayi di project/showcase/tools/production/ (gendong-bayi-bluey.js/json, gendong-lens.js, gendong-bayi-pose-bluey.js, gendong-bayi-stage-bluey.js). 13 shot dalam 6 panel, fokus kedalaman, lampu, arah pupil dan jeda kepala, kedip individual, telapak terbuka saat tawar, mainan. Shader dipersiapkan sebelum play agar shot Ajakan tidak terlewat. Chrome dua kali putar 38 dtk 13/13, HTTP 200, node --check dan world-location.test.mjs 10/10. Setelah playback seek 13→32→13 beda 16 nilai kanal maks 1/255, berikutnya identik. Tatapan masih via UV, belum tracking otomatis. production/reviews/gendong-bayi-bluey/r237/Gendong-Bayi-r237.mp4 1280x720 H.264/AAC lama, 24fps 912 frame. 15 sampel shots.jpg ditinjau. Belum commit. Berikutnya tinjau kontak mata 6–8 dan 25–31 dtk bersama pengguna.

### Revisi 236 · READY · 2026-12-26T16:43:58 · Codex
- Gendong bayi, kamera meja, dapur pastel, arah pupil dan kepala, kemunculan anak dan posisi akhir spons. gendong-bayi-bluey.js/json, gendong-bayi-pose-bluey.js dan gendong-bayi-stage-bluey.js. Chrome 10 sampel termasuk 11.99/12 tanpa error. Berikutnya tinjau pengguna, belum ekspor MP4.

### Revisi 235 · READY · 2026-12-26T16:32:30 · Codex
- gendong-bayi-bluey.js/json dan gendong-bayi-stage-bluey.js memakai pin_home dan dapur rumah tersambung, enam burung 3D. Chrome seek 8 waktu termasuk cut 4.96/5, tes world-location 10/10 dari project/showcase. Preview port 4175, belum ekspor MP4. Berikutnya tinjau warna dan komposisi pengguna.

### Revisi 234 · READY · 2026-12-26 16:23:50 +07:00 · Codex
- Ikon kendaraan dan tujuan Kota Halo kini menampilkan nama di bawah ikon. Grid membungkus sesuai lebar panel. Lint dan build lulus. Visual browser belum diperiksa.

### Revisi 233 · READY · 2026-12-26 16:15:11 +07:00 · Codex
- Tombol kendaraan dan tujuan cepat Kota Halo menjadi ikon kotak 40px dalam grid yang membungkus. Nama tersedia lewat tooltip dan label aksesibilitas.
- Town3DHud.tsx dan index.css diperbarui. Lint dan build lulus. Visual browser belum diperiksa. Berikutnya tinjau panel Kota Halo di port 3000.

### Revisi 232 · READY · 2026-12-26 16:05:26 +07:00 · Codex
- Panel kanan World Generator dirapikan menjadi satu kolom untuk kontrol panggung. Tombol dan formulir membungkus sesuai lebar panel. Label Panggung dipersingkat.
- ControlDock.tsx dan index.css diperbarui. Lint dan build lulus. Pemeriksaan visual browser belum dilakukan. Berikutnya tinjau panel di port 3000.

### Revisi 231 · READY · 2026-12-26 16:00:29 +07:00 · Codex
- World Generator: kontrol studio disatukan di panel kanan yang bisa dibuka/tutup (tombol atau H). Tampilan awal Full 3D. Kontrol properti dan navigasi ruangan berada di panel yang sama.
- Berkas: project/world-generator/src/App.tsx, components/ControlDock.tsx, index.css. Lint dan build lulus. Pemeriksaan visual browser belum tersedia. Berikutnya pengguna meninjau http://127.0.0.1:3000.

### Revisi 230 · READY · 2026-12-26 15:47:13 +07:00 · Codex
- World Generator 3000 menjadi studio utama. World Studio 4175 tetap tersedia untuk preview lokasi.
- Menambahkan mobil pemadam di Kota Halo 3000 lewat HaloStageEngine, Town3DHud dan App. Tombol Mobil Pemadam, interaksi dekat E, kemudi, kamera mengikuti, sirene, klakson H, tangga L, turun Esc. Menggunakan model dan fisika bersama.
- Lint dan build World Generator lulus. Tes world-location dan halo-house-studio 11/11 lulus. Kedua URL lokal merespons. Uji visual interaktif browser belum tersedia.
- Belum ada commit atau push. Berikutnya tinjau kontrol pemadam di Kota Halo 3000.

### Revisi 229 · READY · 2026-12-26 15:39:05 +07:00 · Codex
- Rumah Halo World Studio 4175 memakai buildFull3DHaloHouse dan aturan jalan World Generator 3000 melalui bridge bersama. Tujuh ruang, pintu dan tangga memakai koordinat yang sama. Ruang lain tetap memakai pembuat semula.
- Berkas world-bridge-entry.ts, world-generator-core.js, world-location.js, world-studio.html dan test/halo-house-studio.test.mjs. Build bridge, lint, test:all lulus. Uji browser visual belum tersedia pada sesi ini.
- Berikutnya tinjau visual dapur dan tangga di World Studio.

### Checkpoint aktif · Imajinasi Naoki

- **Revisi dan status** — 239 · READY · 26-12-2026 14:41:15 WIB · Codex.
- **Katalog 11 kucing** — Gendong bayi 38 detik 24fps Bambang Poncat Ireng, tools/production/gendong-bayi-bluey.html, gendong-room.ts esbuild full3d_kitchen_sunny, rumah 159, musik dan burung tanpa sulih suara. production/reviews/gendong-bayi-bluey/Main-Gendong-Gendongan.mp4, panel-3d.jpg, dapur-3d.jpg. Chrome playback, orbit, 912 frame. Selanjutnya tinjau kontak telapak dengan meja dan mainan dari samping. Koreksi cekungan mata kiri Naoki, kelopak cermin, driver independen dicek Blender, Kedip 32/68/100 di preview, 23 kontrol. naoki-mata-15.jpg, 8 sampel dan 5 tes lulus. Naoki alis di blender/tools/production/naoki_brows.py + export_all_bluey_cast.py --only Naoki. production/reviews/kungfu-bluey/Naoki-Alis.blend dibuka ulang 6 shape keys, GLB dan profil 19 kontrol. Sinkron di kungfu-pose-bluey.js saja. 5 tes lulus, naoki-alis.jpg 8 sampel dan preview t=15 dicek. Berikutnya tinjau sudut ekstrem. Kungfu Bluey Naoki alis dipisah dari mulut di export_all_bluey_cast.py dan naoki_profile.json, rahang mengikuti viseme dan lidah mundur di preview JS. Tes popo-kungfu-bluey 4/4, 1681 sampel, bukti production/reviews/kungfu-bluey/naoki-mouth-15.png. GLB asli tetap. Berikutnya tinjau saat diputar. Naoki Mullet AN_Naoki_Baby_Crawl 97650–97793. naoki_crawl.py dan naoki_mullet.py koreksi bobot dagu, hapus offset Head, kecilkan tawa. production/reviews/halo-pontu-catalog/Naoki.blend, player/Naoki.js, Naoki-leher.png sampel depan samping, Naoki-merangkak.mp4 144 frame Chrome decode sukses, Katalog-Player.zip. Berikutnya cek klip lain dengan dagu baru.
- **Poncat gerak** — Poncat pontu-style-feline salinan production/reviews/poncat/pontu-style/catalog/Poncat.blend, index.html, Poncat-Katalog.zip, Poncat-demo.mp4 9 detik. 876 klip r003 via nama + 115 ekspresi + 4 uji dan lari/kungfu asli. 996 rentang audit.json 3 sampel per rentang finite dan berubah, poses.jpg 24 sampel diperiksa. blender/tools/production/poncat_catalog.py dan check_poncat_catalog.py, project/showcase/tools/production/poncat-samples.mjs. Gestur jari dan mimik adaptasi, tangan berimpit dengan badan pada sebagian pose, belum tinjau visual semua atau ganti showcase. Berikutnya cek silang tangan Gangnam dan Macarena.
- **Enam kucing** — production/reviews/pontu-style-v2/ berisi Pobi (Taytay kiri), Pobo lebat, Ireng, Bambang dan Cupi dewasa, Popo rapi. Blender-6-Kucing.zip, Kucing.png, Kucing.mp4, Gerak.png, verification.json. Buka ulang 6/6, 118 frame tiap karakter, hierarki 44 tulang dan 8 action, mesh valid dan kedip aktif. 36 sampel diperiksa visual. Detail wajah Ireng gelap, belum promosi showcase. Berikutnya tinjau pengguna.
- **Telinga kucing** — Ido wajah mulus tanpa jumbai, kumis tipis dan corak jingga di production/reviews/ido/pontu-style/. Enam salinan Popo Poncat Bambang Belang Bobol Pontu di production/reviews/pontu-style-feline/ memakai bentuk hidung dan telinga Cupi. BLEND PNG MP4 serta verification JSON. 7/7 rig 44 tulang, 8 action, 118 frame delta tulang dan mesh lengan kaki nol. Kucing.png dan Gerak.png diperiksa, garis kedip samar di beberapa model. Sumber dan showcase aktif tetap. Berikutnya tinjau pengguna sebelum promosi.
- **Cupi Pontu** — Cupi perempuan saja di production/reviews/cupi/pontu-style/ dengan kalung toska liontin hati, blush, bulu mata mengikuti BlinkTop, telinga pendek melebar dan hidung kecil. Cupi - awal.blend cadangan. Cupi - Rig dan Animasi.blend, Cupi.png, Cupi.mp4, poses.png (6 pose diperiksa), verification.json. Buka ulang 44 tulang, 8 action, 118 frame delta tulang dan mesh lengan/kaki nol. Belum ubah model aktif atau karakter lain. Berikutnya tinjau bentuk telinga dan hidung bersama pengguna sebelum perluasan.
- **Bobol Pontu** — Bobol perempuan tabby jingga berbulu tebal, pita ungu, blush dan bulu mata di production/reviews/bobol/pontu-style/ (Bobol - Rig dan Animasi.blend, Bobol.png, Bobol.mp4, poses.png, verification.json). 118 frame gerak dasar identik Poncat, kedipan sinkron. Dua studi awal di belang/pontu-style/tabby/. Belang tiga warna tetap utuh. Berikutnya tinjau desain Bobol.
- **Bambang Pontu** — Bambang jingga krem di production/reviews/bambang/pontu-style/ dengan Bambang - Rig dan Animasi.blend, Bambang.png, Bambang.mp4 dan poses.png. Kalung dan lonceng mengikuti Spine.002. Verifikasi 118 frame tulang dan mesh utama termasuk mata identik Poncat feline, verification.json. Belum memasang pustaka Bluey tambahan atau mengganti aset aktif. Berikutnya tinjau visual pengguna.
- **Poncat Pontu** — production/reviews/poncat/pontu-style/feline/ berisi Poncat - Rig dan Animasi.blend, Poncat.png, Poncat.mp4 dan poses.png. Shape key Poncat Feline mengecilkan hidung dan memendekkan moncong, kumis 3 per sisi mengikuti Head. 118 frame dirender, enam sampel MP4 diperiksa. Versi sebelumnya utuh. Berikutnya tinjau desain wajah.
- **Popo Pontu** — Popo dari Pontu - Rig dan Animasi.blend disimpan terpisah di production/reviews/popo/pontu-style/Popo - Rig dan Animasi.blend. Hanya material dan warna atribut, rig 44 tulang, 8 action, 118 frame mesh dan matriks tulang identik (selisih maks 0 di verification.json). Popo.mp4 768x768 24fps, Popo.png, poses.png ditinjau. Belum mengganti aset aktif. Berikutnya tinjau pengguna.
- **Cupi Honey** — Sampel cupifix7 + lengan atas sampai jari Honey Soft, pangkal bahu Cupi. blender/tools/production/cupi_honey.py menghasilkan production/reviews/cupi/r003/honey/cupi-honey.glb dan profile.json. Preview compare=cupi7,cupi-honey. Chrome 828 pilihan seek/reset lulus, PNG Buka telapak, Walking (Meshy), Gangnam Style di folder sampel. node --check preview.js lulus. Lint gagal karena three dan tipe di world-generator. Tekuk jari kolektif, lipatan siku dan pergelangan masih terlihat. Berikutnya uji gerakan ekstrem dan sesuaikan rotasi telapak. Aset asli utuh, belum commit.
- **Honey Tabby** — Popo Honey Soft mengikuti referensi Buka telapak, GLB terpisah production/reviews/popo/honey-v3/popo-honey-soft.glb dari blender/tools/production/honey_popo.py. preview.js dan popo-honey.html memakai Soft, honey-retarget.js mengecualikan ekor dari bobot dan tekukan jari. Chrome 829 pilihan bersama, sampel tail/ Buka telapak, Walking, tertawa, Side Shot, Heavy Hammer Swing, Skill 02 serta side-soft/1,2,4. Ekor tidak melar di sampel, pangkal masih tipis dari samping. Lint lulus. Belum semua klip ditinjau. Berikutnya tinjau siluet ekor samping dan ekspresi ekstrem. Belum commit.
- **Kungfu Popo r016** — **Pontu r003 · bercak lengan & pergelangan selesai diperbaiki (menunggu tinjauan pengguna sebelum diperluas ke kucing lain)**. Fokus hanya Pontu; kaki kanan gelap, telapak putih, proporsi tubuh, dan ekspresi tetap identik dengan sampel yang disetujui.
- **Akar masalah (terkonfirmasi via diagnostik Three.js + audit GLB)** — `production/candidates/pontu/r003/pontu_showcase.glb` asli menyimpan **`2.609` vertex dengan vektor `NORMAL` terbalik** (`dot(stored, geo) < 0.0`, hingga `-1.000`): **`724` di sisi bawah telapak/pergelangan (`Y 0.5–0.7`)**, **`1.519` di siku/ketiak (`Y 0.9–1.3`)**, dan `342` di bahu atas (`Y 1.3–1.6`), meski winding segitiga 100% keluar (`1` komponen tertutup, `signed vol = +0.668`, `0` segitiga degenerat). `sample_pontu_coat.py` r148 sebelumnya hanya menghaluskan normal yang sudah terbalik pada `Y 0.69–1.39` sehingga bercak putih bergerigi di pergelangan/telapak dan hotspot siku tetap muncul. Morph `NORMAL` lama (`Kepal`/`Tunjuk`/`Genggam`/`SpriteAxilla`) juga ikut menyuntikkan delta normal lama hingga `1.9289`. Uji isolasi Three.js (`basic_unlit`, `matte_with_mn`, `matte_no_mn`, `normal_vis`, `RED=BackSide`, `SUN/RIM/HEMI_ONLY`, `recomputed_normals`) mengonfirmasi bukan efek garis pukulan, bukan tekstur, bukan `doubleSided`.
- **Perbaikan (`blender/tools/production/sample_pontu_coat.py`)** — (1) Backup r148 disimpan di `production/reviews/pontu/r003/coat/r148-backup/{pontu.glb,pontu.json}` (`f7200c84f12d0fd5f6e40506085f0a19009b07312cfb5ea608b82b441c5970d4`), (2) normal dasar `SM_Tubuh menyatu` dibangun ulang dari normal geometris keluar yang di-weld (`unique` position) lalu dihaluskan lembut di lengan/siku/pergelangan/ketiak dengan *safety clamp* (`dot >= 0.35`) sehingga **vertex terbalik turun dari `2.609` menjadi `0`** (`p1 = +0.935`, `p5 = +0.985`, `med = +1.000`), (3) delta `NORMAL` seluruh morph target dinetralkan pada mask lengan–tangan–ketiak (`Y 0.50–1.48`), (4) perataan bobot lengan–pergelangan tetap mengecualikan jari & kaki, (5) tekstur palet dua warna kaki kanan gelap + telapak putih & material `doubleSided: false` tidak diubah. Hasil: `production/reviews/pontu/r003/coat/pontu.glb` (`16.978.516` byte, SHA-256 `0528f9856e4b2a297b92f498a2a084dbe4d7dfc91fb60ec29736f410cdf6fd6e`) & `pontu.json`.
- **Verifikasi** — 12/12 tampilan Chrome (`off`/`kungfu`/`bee` × `1`, `11.62`, `32`, `62` dtk) diperbarui di `production/reviews/pontu/r003/arms/pontu*.jpg` + `motion_sheet.jpg` (12 frame gerak kontinu `10.8–12.6`, `31.4–32.5`, `61.2–62.6` dtk) + `closeup_11.62.jpg` & `closeup_62.jpg`. Bercak putih bergerigi di pergelangan/telapak & hotspot kuning siku hilang total, jari terpisah rapi, pergelangan tidak gepeng, kaki kanan gelap & telapak putih utuh (catatan minor: garis lipatan kecil sangat tipis hanya saat diperbesar ekstrem di bawah ketiak `t=11.62/32`). `npm run lint` (`tsc --noEmit`) dan `npm run test:all` (`96` showcase + `22` movie) lulus. Belum commit atau push; tampilkan hasil ke pengguna di `http://127.0.0.1:4175/tools/production/popo-kungfu.html?character=pontu&costume=off&coat=new&v=151` sebelum memperluas ke kucing lain.
- **KEPUTUSAN PENGGUNA: model kucing Halo final = `Popo r016` + rollout (DISETUJUI)** — Pengguna menyetujui seluruh 11 kucing Halo memakai model `Popo r016` sebagai standar aktif: `popo/r016`, `ido/r004`, `bambang/r003`, `belang/r003`, `bobol/r003`, `cupi/r003`, `ireng/r003`, `pobi/r003`, `pobo/r003`, `poncat/r003`, `pontu/r003` (terpasang di `HALO_REVISIONS` pada `project/showcase/tools/production/preview.js`). Semua pekerjaan model/animasi baru untuk kucing Halo harus memakai revisi ini sebagai basis; jangan kembali ke `r012`–`r015` atau `r002`/`r003` lama (paket lama tetap utuh sebagai riwayat). Pembuatnya: `blender/tools/production/apply_r016_to_cats.py` + `project/showcase/tools/production/package-halo-r016.mjs`.
- **Kungfu Popo r016** — Pilihan karakter di demo kostum kungfu.
- **Rollout Model `Popo r016` ke Seluruh 11 Kucing Halo (`ido/r004`, `bambang/r003`, `belang/r003`, `bobol/r003`, `cupi/r003`, `ireng/r003`, `pobi/r003`, `pobo/r003`, `poncat/r003`, `pontu/r003`)** — Diterapkan secara otomatis dan reproduksibel lewat `blender/tools/production/apply_r016_to_cats.py` + `project/showcase/tools/production/package-halo-r016.mjs`: (1) seluruh 10 kucing Halo lainnya kini memakai tubuh-lengan-tangan menyatu `Popo r016` (`.R→.L` mirror bersih, pronasi telapak ke dalam `-131°/+131°`, 16 tulang `Finger*` bebas cross-bleed, `SpriteVolume.Forearm` nol-stretch di telapak/jari, `fit_normals` + `seams` ketiak bilateral), (2) proporsi tinggi & kegemukan tiap kucing tetap utuh (`arm_scale` isotropis agar lengan/jari tetap bulat proporsional dari Ido ramping hingga Bambang besar gemuk), (3) corak bulu `Body.png` masing-masing (belang calico, garis tabby Bobol, totol Ido, paha hitam + kaos kaki putih Poncat/Pontu) ditransfer via proyeksi UV barycentric terpisah torso/lengan dengan *anti-seam centroid snap* (`0` garis seam UV), (4) seluruh 10 kandidat baru lulus `validate-profile.mjs --release` (`10/10 missing: []`), `HALO_REVISIONS` di `project/showcase/tools/production/preview.js` diperbarui ke revisi terbaru (`popo: r016`, `ido: r004`, 9 lainnya `r003`). QA visual Chrome 12/12 karakter (pose `rest`, `walking`, `strut`) diverifikasi mata di `production/reviews/all-cats-r016/{group1,group2}_{rest,walking,strut}.png`. Perbaikan lanjutan: cekungan leher dihapus (lebar leher melandai ke `neck_ratio`, blend lengan dijaga di bawah `z<1,56`), pinggul/kaki dihaluskan (skala transisi C2 `thigh_ratio→w_ratio` + relaksasi geometri & normal), `SM_GarisTelapak.L/R` dinormalisasi ke skala 1 (tidak lagi melayang di pinggul), masker `fit_normals` dipetakan per proporsi bahu. `npm run lint` dan `npm run test:all` (95+22) lulus. Belum commit.
- **Popo r016 (Base r012 `.R→.L` Mirror Bersih + Nol-Stretch `SpriteVolume.Forearm` + Pronasi `-131°/+131°` Bawah Siku + Rig 16 Jari + `fit_normals` Seams)** — Kandidat lokal `r016` dibangun ulang bersih dari `production/candidates/popo/r012/Popo.blend` asli lalu disegel via `package-popo-sprite.mjs --r012-mirror --seal`, `missing: []`: (1) sisi kanan bersih `r012` (`.R`, `-X`, sisi kiri layar yang bebas bayangan ketiak) dibisect & di-mirror penuh ke sisi kiri (`.L`, `+X`) (`0` edge non-manifold, `sym_err = 0,000000 m`, semua shape key, UV, material, `SM_GarisTelapak`, & vertex group `.R ↔ .L` simetris eksak), (2) **perbaikan akar jari memanjang 2,5× saat siku menekuk (`Confident Strut`, `Hug`, dll.):** delta `13,8 cm` pada `SpriteVolume.Forearm.L/R` di pergelangan, telapak & jari (`z < 1,06`) dinolkan persis (`0,0000 m`, menyisakan koreksi mikro `≤ 8 mm` hanya di sendi siku) + `indexed-clips.js` melewati track `translation`/`scale` tulang `/^Finger/i` dan menyelaraskan offset translasi tulang non-root, (3) pronasi `-131°` (`.L`) / `+131°` (`.R`) dipindahkan di bawah bahu (`z = 1,18 → 0,90`) dengan 24-pass radial-preserving relaxation & normal smoothing sehingga lengan bawah licin tanpa kerut dan **telapak menghadap ke dalam (`-X/+X`) dengan jempol ke depan (`-Y`) sejajar 100% dengan tulang `Hand.L/R` dan Naoki**, (4) 16 tulang `Finger*` ditempatkan tepat di 4 jari dengan bobot kapsul top-4 bebas cross-finger bleed & roll `+Z` ke punggung tangan, (5) `fit_normals` dengan bilateral `seams` armpit normal smoothing diterapkan ke `popo_showcase.glb` (`11,5 MB`, 56 objek / 110 node) sehingga kedua ketiak mulus bebas garis bayangan. Verifikasi Chrome mata langsung pada `Popo r012 vs r016` (8 pose di `production/reviews/popo/r016/` termasuk `strut.png`, `neutral.png`, `palms.png`) dan `Naoki vs Popo r016` (`Confident Strut`, `Boxing Practice`, `Gangnam Style`, `Walking`) — kepalan pendek rapi sejajar Naoki, nol pemanjangan jari, kedua ketiak & lengan bawah mulus. `npm run lint` dan `npm run test:all` (90+22) lulus. Belum commit atau promosi. Selanjutnya tinjau pengguna pada `http://127.0.0.1:4175/tools/production/preview.html?compare=popo-r012,popo-r016` dan `?compare=naoki,popo-r016`.
- **Popo r015 (Cat Paw Mitten + Pastel Pink Toe Beans)** — Kandidat lokal r015 dari r014 disegel via `package-popo-sprite.mjs --paw-mitten --seal`, `missing: []`. Mengganti jari terpisah dengan **telapak kucing bulat lembut (mitten paw)** bergaya `project/Meshy_AI_Garden_Hug_Cat_20261224_animate.glb` secara live lewat Blender MCP (`pid 26044`, `0` edge non-manifold, `7,0 MB` GLB): (1) telapak menghadap ke dalam (`-X/+X`) dengan tonjolan jempol bulat lembut menghadap ke depan (`-Y`) seperti Naoki, (2) bantalan telapak kucing **3D pink pastel** (1 bantalan utama + 3 toe beans menggunakan material `Pipi • merona`) ditanam rapi di `SM_GarisTelapak.L/R` (tetap 56 objek / 110 node GLB), (3) 16 tulang `Finger*` & morph `Buka/Kepal/Genggam/Tunjuk` disesuaikan untuk menekuk/membuka paw dengan mulus tanpa jari pecah di `Gangnam Style` maupun `Walking (Meshy)`, (4) `presentPalm` di `sprite-study.js` & `popo-acting.js` memutar bantalan pink menghadap kamera di `Buka telapak`. Preview `Popo r012 vs r015` (`preview.js`) memuat 829 opsi bersama; 7 sampel Chrome diverifikasi di `production/reviews/popo/r015/{neutral,deformation,palms,acting,gangnam,walking,turnaround}.png`. `npm run lint` dan `npm run test:all` (90+22) lulus. Belum commit atau promosi. Selanjutnya tinjau pengguna pada `http://127.0.0.1:4175/tools/production/preview.html?compare=popo-r012,popo-r015` (dan jika disetujui, siap diterapkan ke 10 kucing Halo lainnya).
- **Popo r014** — Kandidat lokal r014 dari r013 disegel, `missing: []`. Memperbaiki lengan atas yang sebelumnya terlihat "berotot" (sikut ke bahu) di r012/r013 melalui `blender/tools/production/slim_popo_upperarms.py` + `package-popo-sprite.mjs --slim-upper --seal`: (1) membersihkan kebocoran bobot `UpperArm.L/R` di rusuk bawah (`z<1.29`, maks `0.64`) dan leher/trapezius (`z>1.51`, maks `0.40`) yang memicu sayap ketiak & punuk bahu, (2) melangsingkan dan membulatkan tabung lengan atas netral (`r_goal 0.126 -> 0.108`) agar serasi dengan lengan bawah donor `figur-karakter-v2.glb`, (3) membangun ulang `SpriteAxilla.L/R` bebas punuk trapezius (`maxAxillaDelta 0.0601` vs `0.1907` pada r013) dengan **34.379 vertex sikut–pergelangan–jari terkunci persis (`maxOpenDelta 0.0`)**. Preview `Popo r013 vs r014` (`preview.js`, `popo-acting.js`, `sprite-study.js`) memuat 829 opsi bersama; 6 sampel Chrome diverifikasi di `production/reviews/popo/r014/{neutral,deformation,palms,acting,gangnam,turnaround}.png`. `npm run lint` dan `npm run test:all` (90+22) lulus. Belum commit atau promosi. Selanjutnya tinjau pengguna pada `http://127.0.0.1:4175/tools/production/preview.html?compare=popo-r013,popo-r014`.
- **Popo r013** — Kandidat lokal r013 disegel, missing []. refit_popo_arms.py --seams memperhalus sambungan bahu dan ketiak bilateral serta arah pantulan. Telapak tetap sama (maxOpenDelta 3,46e-7 atau lebih kecil). Monolog memakai r013 dengan timing r012. Chrome memuat 829 opsi bersama r012/r013, 6 sampel preview dan monolog di production/reviews/popo/r013/ termasuk monolog/9.26.jpg dan ax-r013.png. Kilatan hilang di pose referensi, sisa lipatan tipis saat diperbesar. test:all 90+22 dan lint lulus. Belum commit atau promosi. Selanjutnya periksa pose silang ekstrem sebelum promosi, belum cek visual semua klip.
- **Popo r012** — Kandidat Popo r012 dari r011, refit_popo_arms.py dan package-popo-sprite.mjs --refit --seal missing []. Bahu, ketiak dan siku dikoreksi di pose netral dan angkat, normal khusus di GLB setelah ekspor, telapak r011 tetap. Monolog r012 dan preview r011 vs r012 aktif. Bandingkan figur-karakter-v2 asli di production/reviews/popo/r012/source-r012.png dan monolog 10.3.jpg. Sampel visual dan 88+22 tes serta lint lulus. Belum semua 829 gerakan ditinjau, bentuk ketiak sedikit berbeda dari donor. Belum commit. Berikutnya tinjau tangan menyilang dada dan kepalan sebelum promosi.
- **Popo r011** — Kandidat r011 dari r010 dengan lengan langsung dari figur-karakter-v2.glb. POPO_ARM_SOURCE menunjuk ke GLB v2 untuk graft_popo_arms.py, package-popo-sprite.mjs --graft --seal missing []. Ukuran seragam 1.72, bahu dijahit, 18736 vertex di luar sambungan pada Buka selisih maksimum <1e-6 di Blender. Preview r010 vs r011 829 opsi, monolog r011 dan bukti production/reviews/popo/r011. Tes 87+22 dan lint lulus. Masih tampak lekukan di beberapa pose, warna bulu Popo tanpa tekstur donor. Belum commit. Berikutnya tinjau siku, kepalan dan silang dada sebelum promosi.
- **Popo r010** — Kandidat r010 dari r009 di Blender melalui fit_popo_paws.py dan package-popo-sprite.mjs --fit-paws --seal, missing []. Siluet mengikuti figur-karakter-v2 dengan mesh dan rig Popo sendiri. Koreksi SpriteAxilla dan tekuk siku monolog. Preview r009 vs r010 memuat 829 opsi bersama, sampel Chrome di production/reviews/popo/r010 termasuk monolog 1 dan 10.3 detik. Tes 86+22 dan lint lulus. Masih ada lipatan kecil dekat pergelangan. MP4 lama r009. Belum commit. Berikutnya periksa silang dada dan kepalan sebelum promosi.
- **Popo r009** — Kandidat r009 tersegel missing [], volume dari r006 dipulihkan lokal pada rig r008 lewat round_popo_arms.py. Putaran presentPalm hanya pada monolog dan studi Buka telapak. Preview r008 vs r009 829 opsi, tinjauan pose angkat lengan dan telapak. MP4 tanpa suara production/reviews/popo/r009/monolog/sehari-penuh-kejutan.mp4 720p 30 fps 2115 frame. Tes 86+22+69, lint dan build lulus. Garis tipis ketiak masih terlihat dekat. Belum commit. Selanjutnya tinjau pose silang dada sebelum promosi.
- **11 Kucing Halo 3D-Shaded + Rest Pose Telapak Alami + Katalog Penuh 922 Gerak & Mode Perbandingan N+** —
  - **Rest pose lengan & telapak (11/11 kucing Halo):** Seluruh 11 kucing Halo versi 3D shading baru (`popo/r005`, `ido/r003`, `bambang/r002`, `belang/r002`, `bobol/r002`, `cupi/r002`, `ireng/r002`, `pobi/r002`, `pobo/r002`, `poncat/r002`, `pontu/r002`) telah di-adjust di Blender menjadi A-pose bahu ringan (`±14°`) + pronasi telapak ke dalam **90° bertahap** (`UpperArm 10°` + `Forearm 50°` + `Hand 30°`, `Thumb-Mid dY = -0,079`) sehingga telapak menghadap samping/dalam seperti Naoki `r005`, tanpa kerut pergelangan, dan seluruh shape key (`57–61` kontrol termasuk 8 morph tangan `paw.*` bilateral) serta constraint `IK_Hand.L/R` tetap utuh. Paket lama (`r001`/`r002`/`r003`) tetap utuh tidak ditimpa.
  - **Katalog penuh 876 klip skeletal (5 pustaka) + 115 sampel Bluey/Popo = 922 gerakan unik per kucing Halo:** `retarget-meshy-all-halo.mjs` menargetkan skeleton `popo/r005` untuk 688 klip Meshy/Mixamo/Monster (`project/showcase/animations/halo_meshy_all_anims.glb`, SHA-256 `482d722df2858049372b2c11800992722e8ed18fcff5ee564bac3d772b49750c`, A-pose + 16-bone `v3-paw` finger curl). Seluruh **11/11 kandidat kucing Halo** kini mendaftarkan 5 pustaka & 876 klip skeletal di `profile.json`, `clips.json`, dan `READY.json` serta lulus `validate-profile.mjs --release` (`11/11 PASS`, `missing: []`). Rest-basis quaternion remap `L * q * R` di `project/showcase/engine/production/indexed-clips.js` menjaga kompatibilitas silang antara klip Halo lama (`r003`) dan rest pose baru (`r005`).
  - **Perbaikan Naoki `r005` & Preview N+:** Perbaikan lengan Gangnam C1-smooth (`arm-clearance.js`), mata center tanpa double-yaw & stabilisasi bibir bawah (`naoki-v10.js`), pencarian real-time `#search`, filter `#onlyShared` (692 animasi bersama Naoki × Halo), dan mode perbandingan **2–6 slot sinkron** (`preview.html`, `preview.js`). Bukti QA visual Chrome 12/12 karakter: `production/reviews/popo/r005/` & `production/reviews/all-cats-v2/{group1_walking.png,group2_walking.png}`. Server lokal 4175 aktif. Belum commit.
- **Popo v4 & 11 Kucing Halo (Katalog Penuh 299 Gerak)** — Seluruh **270 item katalog utama** (154 `halo_showcase_anims`, 1 `Dance 192f` dari `halo_dance_192_anims.glb`, 115 sampel ekspresi `BLUEY_POPO_SAMPLES`) + **25 klip Meshy/Mixamo retargeted** (`halo_retargeted_anims`) + 4 uji cepat rig = **299 opsi** dalam 32 `<optgroup>` telah dipetakan, diaudit (0 tulang tak cocok, 0 NaN pada rig 54-tulang Halo), dan dipasang ke `popo/r003` (`profile.json`, `clips.json` 188 klip skeletal, `READY.json` disegel ulang) serta **seluruh 10 kucing Halo lainnya** (`ido`, `bambang`, `belang`, `bobol`, `cupi`, `ireng`, `pobi`, `pobo`, `poncat`, `pontu`) via `project/showcase/engine/production/halo-catalog.js`, `preview.html`, dan `preview.js`. Uji Chrome langsung: **11/11 kucing Halo × 299 opsi lulus** (`catalog-299-qa.png`, `all-11-cats-299-qa.png`). Catatan QA visual: `AN_HaloRetarget_MESHY_Backflip_inplace` titik baliknya turun mendekati lantai (dicatat di `clips.json`). Validasi `--release`, `npm run test:all` (78+22), `lint`, dan `build` lulus. Server lokal 4175 aktif. (Catatan model: perubahan mesh `Popo • Tubuh menyatu` pada Popo-v4 adalah hasil sculpt manual pengguna — tekstur `Body/Eye/eye_outline` tiap kucing sudah terpasang masing-masing; jika ingin bentuk tubuh menyatu v4 diterapkan ke 10 kucing lain, perlu adaptasi mesh/sculpt Blender terpisah.)
- **Popo Meshy** — 25 klip halo_retargeted_anims terdaftar sebagai unreviewed di profile.json dan clips.json Popo v4 r003. Preview memuat 59 opsi, Gangnam dan Macarena diperiksa visual, seluruh opsi diuji otomatis untuk pose berubah, seek stabil, dan reset. READY.json diperbarui. Test web 78+22, lint, build, Blender 69 lulus. Belum promosi G1 karena tinjauan visual seluruh 25 klip belum selesai.
- **Popo v4** — r003 kini memakai Popo-v4 asli, profil 61 kontrol termasuk 8 morph tangan bilateral di SM_Tubuh menyatu. READY.json dan evidence r003 diperbarui. Preview ?popo=r003 tampil, 34 opsi diuji otomatis, palms_respond diputar. Blender roundtrip 4/4, tes Blender 69/69 dengan Python Blender dan ffprobe di TEMP/puppet-qa-ffprobe, test:all, lint, build lulus. Selanjutnya tinjau deformasi ekstrem v4 sebelum promosi G1. Riwayat v3 berikut sudah digantikan.
- **Popo v3** — Popo-v3.blend asli + GLB v3 dengan pergelangan dan pencahayaan bahu diperhalus oleh project/showcase/tools/production/smooth-popo-wrists.mjs. r003 disegel ulang sesuai permintaan. Cadangan v2 di .agent-handoff/popo-v2-r003-069. Preview /tools/production/preview.html?popo=r003, URL GLB sesuai hash. Validasi --release, Blender roundtrip 4/4, Chrome 34 opsi, bukti production/reviews/popo/r003 dan production/candidates/popo/r003/evidence. Blender 69, Showcase 78, film 22, lint dan build lulus. Server lokal 4175 berjalan. Belum commit. Selanjutnya G1 independen sebelum promosi r003 menggantikan r002.
- **Acuan** — `feature/shorts-pipeline`, base `b7fb643` + revisi Episode v2.1 lokal (P0.1–P0.4, P1.1–P1.2 & render ulang HD Tesla T4 selesai; menunggu tinjauan kreatif pengguna atas MP4 baru).
- **Sudah selesai** —
  - **Tahap 1–7 & `naoki/r005` (050–058):** 12/12 karakter `accepted_asset` dengan `exceptions: []` (termasuk perbaikan ketiak hoodie `naoki/r005`), 12/12 rig produksi `HEALTHY`, 28 klip Naoki terkurasi visual (24 approved), motion library 962 klip, Pilot C4 18 dtk lulus 5/5.
  - **Tahap 8 v2.1 — Perbaikan Sistemik P0.1–P0.4 & P1.1–P1.2 + Render Ulang HD Penuh (`87,7 dtk` · `2.631 frame` · `1280×720 30fps` + Audio):**
    - **P0.1–P0.2 (Ekspresi Wajah Bluey-Style):**
      - Ditemukan & diperbaiki bug akar kritis di `naoki_episode_v2_eval.js`: pemanggilan `applyPersonalityOverlay` sebelumnya tertukar urutannya sehingga **menghapus seluruh `controls` menjadi `{}` pada setiap frame**! Selain itu `pers.timing.reactionDelaySec` kini terbaca benar.
      - Dibuat modul DOM-free baru `project/movie-generator/engine/expression_presets.js` yang memisahkan preset asli `NAOKI_PRESETS` (41 kontrol native `naoki/r005`, tanpa `mouth.teeth` yang menonjol) dan `HALO_PRESETS` (53 kontrol umum + `BlushPop`/`CheekRaise` kondisional untuk 6 kucing yang memilikinya).
      - Seluruh 30 shot / 112+ track aktor kini memiliki **5–8 beat ekspresi dinamis** per shot, gerak telinga/ekor multi-beat, anggukan/ayunan kepala-badan (`buildAliveRotations`), serta dorongan `face.Jaw.Mid`/alis saat dialog dengan prioritas penutupan bilabial `M/B/P`.
      - Unit test tegas di `naoki-episode-v2.test.mjs` menjamin **0 silent drop** (`droppedControlKeys: 0`) dan ekspresi multi-beat aktif pada seluruh 30 shot.
    - **P0.3–P0.4 (Kaki Menapak, Siklus Langkah Kontinu & Anti-Melayang/Meluncur):**
      - Dibuat skrip audit tulang kaki `project/movie-generator/tools/audit-clip-locomotion.mjs` untuk 154 klip Halo & 24 klip Naoki.
      - Diperbaiki **bug klip berhenti/beku setelah 1 siklus** (`bindClip` clamp): kini `naoki_episode_v2_eval.js` & `naoki_episode_v2.js` mendukung `clipSegments` (crossfade mulus) serta loop-wrapping kontinu terhadap durasi klip asli (`AN_Popo_run`, `AN_Mixamo_FastRun`, `AN_Mixamo_Walk`, `MESHY_Walking`, `AN_Popo_run_chase`).
      - Diperbaiki **grounding lantai dua arah** di `naoki_episode_v2.js` memakai kalibrasi `restSoleY` per-karakter (`maxFootHoverMeters: 0.0006 m`, `maxFootSinkMeters: 0.0014 m`), mengganti `S27` (jalan `MESHY_Walking` → berhenti → jongkok), `S13` (jalan maju menghadap kamera), `S05` (catwalk Belang), `S18–S19` & `S22` (lari cepat 1,8 dtk lalu berhenti), serta `S24` (Ireng pakai `AN_Popo_25_glance` bebas T-pose).
    - **P1.1–P1.2 (Staging, Set Ruang Tamu Bluey & Bayangan Per-Kaki):**
      - Jarak antar-aktor `S01`/`S10`/`S28`/`S30` dirapikan (`minSeparationByCut`: `S01 = 0,744 m`, `S30 = 0,644 m`, nol tumpuk, seluruh 12 karakter masuk frame utuh).
      - Ruang tamu `buildLivingRoom()` diperkaya meniru `project/showcase/backgrounds/living_room.jpg` (tekstur lantai kayu hangat, wallpaper garis krem + lis putih, karpet karang bermotif + rumbai, sofa koral berbantal, lukisan dinding, jendela tirai persik + sinar matahari, tanaman monstera pot, rak buku + boks mainan, bantal lantai pastel) + **bayangan kontak lunak FK per-kaki** (`shadowFootL/R` + `shadowBody`).
    - **Render Ulang HD Colab Tesla T4 & Gerbang Verifikasi:**
      - `production/reviews/episode-v2/naoki-imajinasi-v2.mp4` (`25,92 MiB`, `27.182.289` byte, H.264 1280×720 30fps + AAC 44,1 kHz stereo, `87,70 dtk`), dirender pada NVIDIA Tesla T4 (`14,2 fps`, `184,9 dtk`); sesi Colab sudah dihentikan (`No active sessions`).
      - 4 lembar QA terverifikasi mata + sampel langsung dari MP4: `episode-qa-sheet.png`, `s22-silent-acting.png`, `expressions-closeup-sheet.png`, `locomotion-stride-sheet.png`, dan `metrics.json` (**`allPass: true`**).
- **Verifikasi** —
  - `node --test project/movie-generator/test/naoki-episode-v2.test.mjs project/movie-generator/test/naoki-crown-pilot.test.mjs` → **6/6 PASS**.
  - `project/showcase`: 29/29 production tests PASS + `npm run lint` (`tsc --noEmit`) PASS.
  - `production/reviews/episode-v2/metrics.json`: `castLoaded: 12`, `droppedControlKeys: 0`, `activeExpressionFrames: 448/448`, `maxFootHoverMeters: 0.0006`, `maxFootSinkMeters: 0.0014`, `nonLocomotionSlides: 0`, `frozenLocomotionFrames: 0`, `footSlidePass: true`, `minSeparationByCut: {S01: 0.744, S30: 0.644}`, `boundaryJumps: [0, 0.0051]`, `seekDeterministic: true`, **`allPass: true`**.
  - `colab status`: `No active sessions`.
- **Posisi & langkah berikut** —
  - Episode v2.1 siap ditinjau ulang secara visual oleh pengguna pada `production/reviews/episode-v2/naoki-imajinasi-v2.mp4`.
  - Jika pengguna menyetujui hasil visual: tandai Tahap 8 `DONE` (atau lanjutkan opsional **P1.3**: ganti dialog formant ke TTS Indonesia alami per karakter jika diinginkan, lalu commit atas persetujuan pengguna).
- **Berkas sesi terakhir** — `project/movie-generator/engine/expression_presets.js`, `project/movie-generator/tools/audit-clip-locomotion.mjs`, `project/movie-generator/tools/build-episode-v2-scene.mjs`, `project/movie-generator/scenes/three/naoki-imajinasi-v2.json`, `project/movie-generator/engine/naoki_episode_v2_eval.js`, `project/movie-generator/engine/naoki_episode_v2.js`, `project/movie-generator/tools/render-episode-v2.mjs`, `project/movie-generator/tools/colab-render-episode-v2.mjs`, `project/movie-generator/test/naoki-episode-v2.test.mjs`, `docs/animation-production/STAGE8_TODO_NOTES.md`, `AGENTS.md`, `production/reviews/episode-v2/{naoki-imajinasi-v2.mp4,episode-qa-sheet.png,s22-silent-acting.png,expressions-closeup-sheet.png,locomotion-stride-sheet.png,metrics.json}`.
<!-- ANIMATION-CHECKPOINT:END -->

**Cara menyimpan.** Ubah hanya isi di antara penanda checkpoint untuk mencatat progres. Naikkan nomor revisi, waktu, agen, status, tiket, hasil yang terverifikasi, file/bukti, tes, kendala, proses tersisa dan satu tindakan berikut yang konkret. Simpan `IN_PROGRESS` beserta sasaran sebelum mengedit atau menjalankan pekerjaan panjang. Perbarui setiap sublangkah yang bisa diuji, sebelum berpindah tiket, setelah kegagalan dan sebelum berhenti. Jangan menunggu peringatan kuota. Gunakan `READY` untuk estafet, `BLOCKED` jika benar-benar tertahan dan `DONE` hanya setelah seluruh lingkup lulus. Baca kembali blok tersimpan sebelum menutup sesi. Jangan menyimpan rahasia atau menimpa perubahan pengguna.

---

## 0. Active projects and archived workflows

### Ritme wajib untuk film berdialog

#### Acuan adegan aksi dan dialog Rumah Halo · Perang Kue

- Pertahankan pembuka Rumah Halo 0–5 detik dan kontinuitas warna, pencahayaan serta pemeran. Gunakan waktu rekaman final untuk aksen alis, anggukan, tatapan, napas, langkah dan kedipan. Saat memperpanjang adegan, tambah waktu berpikir dan reaksi pendengar. Jangan meregangkan seluruh gerakan mengikuti durasi shot.
- Ukur bukaan rahang dari kuat-lemah suara setiap pemeran secara terpisah sebelum musik dan efek dicampur. Gunakan waktu huruf untuk bentuk vokal, tutup bibir saat M/B/P dan rilekskan saat hening. Buang tag arahan dari viseme. Periksa close-up vokal, konsonan, tawa bersama dan jeda pada kecepatan normal.
- Untuk lemparan, tetapkan pelaku, tangan, sasaran dan waktu benturan. Animasikan perpindahan berat badan, tarikan bahu, siku, lecutan telapak dan gerak lanjutan. Ikat benda ke telapak sampai lepas. Hitung lintasan dari posisi aktual tangan ke sasaran. Sinkronkan arah mata, tangkisan, efek suara dan percikan dengan kontak.
- Tunjukkan posisi relatif pemain sebelum memotong ke detail. Variasikan kamera mengikuti proyektil, sudut rendah, balasan dan pandangan dari atas ketika lintasan bersilang. Pertahankan arah layar dan pastikan tangan, benda serta reaksi penerima terbaca. Periksa frame sebelum, saat dan sesudah kontak, lalu putar ulang pada 1×. Acuan implementasi di project/showcase/tools/production/perang-kue-action.js dan perang-kue-pose.js.

- Arahkan intonasi per perubahan emosi dalam satu kalimat. Tandai kapan karakter ragu, menyadari sesuatu atau mendadak berseru. Pisahkan arahan suara dari teks layar dan viseme. Pertahankan durasi alami kedipan dan napas ketika shot diperpanjang.

- Ukur durasi audio asli setiap pemeran dahulu. Gunakan kecepatan 1× saat sintesis baru, mixing dan playback. Jika kalimat terlalu panjang, perpanjang shot dan timeline. Jangan mempercepat suara atau memotong akhir kata untuk mengejar durasi.
- Rancang tiap giliran bicara dengan urutan tatapan ke lawan bicara atau benda, jeda memahami, aksi, lalu reaksi pendengar. Beri mata sekitar 0,15–0,3 detik untuk mendahului kepala. Sisakan sekitar 0,4–0,8 detik antarbalasan dan 0,8–1,2 detik untuk kejutan atau humor sesuai konteks. Saat diam, pertahankan fokus, napas lembut dan kedipan yang bermotivasi. Pertahankan kecepatan aksi cepat seperti lemparan.
- Sinkronkan ulang kamera, kontak benda, efek suara, ekspresi, viseme dan teks dengan rekaman. Pastikan teks cukup lama untuk dibaca dan tidak bertumpuk. Periksa hasil pada 1× termasuk akhir kalimat dan jeda sebelum menyatakan selesai.

- **[Animation production v1](docs/animation-production/README.md)** — For new production work use Naoki `naoki-senyum-ke-jahil-3d.glb` and the 11 Halo `<id>_showcase.glb` cats. Follow the [sequential handoff](docs/animation-production/RELAY.md). The 21 Meshy cat GLBs are paused in [not_used/meshy-cats/](not_used/meshy-cats/README.md). Preserve historical local demo URLs and the separate Naoki motion libraries.

- **`blender/`** — **Workflow Blender (3D-to-2D):** 1 `.blend` master terbaru per karakter (`blender/characters/<id>/<Nama>.blend` untuk 11 kucing Halo + Naoki), adegan & demo (`blender/scenes/`), 7 paket sumber properti/partner (`blender/packs/`), Python Blender generators (`blender/tools/`), Blender docs (`blender/docs/`), and Python unit tests (`blender/test/`).
- **`project/showcase/`** is the npm root. `showcase-karakter.html` loads the character catalog in `engine/showcase_catalog.js`. Keep runtime exports in `characters/`, `animations/` and `backgrounds/`. Use `npm run dev` for Express/Vite or `npm run preview:studio` for the static server on port 4175.
- **`project/movie-generator/`** contains the film players, `scenes/three/*.json`, `engine/`, `tools/` and `test/`. Keep timing, camera, action and sound synchronized. Preview Poncat at `/project/movie-generator/ido-rooftops.html?castle&poncat` on the static server. Run movie tools from the repository root.
- **`blender/library/`** holds source libraries. Preserve exported URLs using `project/showcase/tools/asset-paths.mjs` across tests, local servers and production builds. The 76-clip GLB lives in `blender/library/motion-library/showcase-sources/`.
- **`archive/`** contains the earlier Canvas studio (`rig-gambar-legacy/`), sprite packs (`shared-legacy/`) and compatibility assets (`poc_bingo/`). Keep new production work in the active projects.
- **`references/`** — **Reference Materials (separate from Halo/Popo production):** `references/bluey-reference/`, `references/characters/{bingo,bluey}/`, `references/backgrounds/yoga_*.jpg`, `references/motion-sets/`, and `references/storyboards/`.

---

## 1. Canvas animation quality rules (mandatory for legacy Canvas maintenance)

Sections 1–3 describe `archive/rig-gambar-legacy/`. Relative `engine/` paths in these sections refer to that directory. Apply the visual principles to current productions while using their own rigs and scene formats.

1. **Always Use Real Illustrated Character Packs (`archive/shared-legacy/characters/*/character.json` or `character-full.json`)**
   - **NEVER** draw procedural vector characters (stick figures, primitive oval heads/limbs) when rigged sprite packs exist under `archive/shared-legacy/characters/`.
   - Every character must animate through `archive/rig-gambar-legacy/engine/rig.js` + `archive/rig-gambar-legacy/engine/skinning.js` with `rendering.meshSkinning: true` so limbs, tails, and torsos deform organically without rigid seams.
   - Five-sprite character packs (e.g., `bambang`, `popo`) omit `arm_far.png`; `archive/rig-gambar-legacy/engine/actor_drawer.js` automatically falls back to `arm_near_open.png`.

2. **Scenes Must Be Declarative JSON (`archive/rig-gambar-legacy/scenes/*.json`)**
   - Put choreography, timing, camera, lighting, occlusion masks, and cast placement in `archive/rig-gambar-legacy/scenes/<name>.json` — **NEVER** hardcode shot choreography or frame numbers inside `archive/rig-gambar-legacy/engine/renderer.js`.
   - Use default single-rig mode for simple 1-character shots (`shot01`–`shot03`). Use `"mode": "multi_rig"` for scenes that need manual actor tracks across cuts, doorway depth layers, or an ensemble cast. A multi-cut scene can have a single actor, as in `popo_tidur_petir`.
   - Use `"interpolation": "smooth"` on keyframe paths to keep momentum through waypoints without overshooting during pauses.

3. **Character-to-Background Visual Integration Rules (No "Pasted-On" Look)**
   - **Bluey illustration reference for every set**: Before creating or revising a background, layout, foreground layer, prop, or accessory, open the relevant illustration in `project/showcase/backgrounds/`. Use `project/showcase/backgrounds/living_room.jpg` as an interior reference and `project/showcase/backgrounds/shot07_garden_lunch.png` for outdoor picnic staging. Match the Bluey-style palette, shape language, line weight, perspective, and simple cel shadows throughout the shot. Carry the same treatment from large furniture down to food and handheld objects. Check a rendered wide frame for layout and a close-up for prop detail against the reference.
   - **Cel-Multiply Contact Shadows**: Always enable `compositing.celMultiplyShadow: true`. Warm mahogany/terracotta `multiply` shadows allow rug/floor patterns to show richly through the shadow, paired with FK-tracked per-foot contact shadows that soften when paws lift mid-stride.
   - **Per-Actor `source-atop` Environmental Lighting**: Always set `compositing.topLightAlpha` (overhead ceiling/sky light rim) and `compositing.floorBounceAlpha` (warm floor/rug bounce light onto paws and lower legs).
   - **Depth Atmosphere**: Mid-depth actors (`"depth": "mid"`) must receive subtle atmospheric lift (`compositing.midHazeAlpha` and `compositing.midBlurPx`) so they visually recede behind foreground occlusion planes.
   - **Pastel Film Harmony**: Against soft illustrated/pastel backgrounds, never over-boost contrast/saturation. Prefer `contrast: 0.94–0.96`, `saturation: 0.95–0.98`, `brightness: 1.01–1.03`, `sepia: 0.03–0.05`, `edgeSoftnessPx: 0.25–0.35`, plus subtle `compositing.sceneGlowAlpha: 0.06–0.08`.
   - **True Architectural Scale**:
     - Foreground actors should fill **~55–68% of vertical frame height** with feet planted firmly on the floor/rug plane.
     - Mid-depth actors emerging from doorways should fill **~70–85% of the doorway opening height**.
   - **Sprite Calibration Without Breaking Shared Packs**: If a specific character sprite PNG has transparent bottom padding or short leg overlap (e.g., `characters/bobol`), apply per-actor `"proportionOverrides"` in the scene JSON (`torso_offset_z`, `ppu_leg`, `sh_near_z_offset`, etc.) instead of altering shared `character.json` files used by other scenes.

4. **Depth Layering & Occlusion Masks**
   - When characters emerge from doorways or pass behind furniture, assign `"depth": "mid"` and define `"occlusionMasks"` (or `"doorwayMasks"`) as pixel-space polygons (`[[x, y], ...]`) matching the foreground trim of the background image.
   - `engine/compositing.js` clips and replays the exact background pixels over `"mid"` actors before drawing `"front"` actors.

5. **Pluggable Accessories Rule**
   - Never add `if (accessory === "...")` branches to `engine/renderer.js` or `engine/actor_drawer.js`.
   - Create a standalone module under `engine/accessories/<id>.js` exporting `{ id, mode, render(ctx, payload), renderBehind?(ctx, payload) }` and register it in `engine/accessories/index.js`:
     - `mode: "overlay"` — drawn on top of the rigged character (e.g., `granny_glasses`, `writing_pen`, `polka_umbrella`), with an optional `renderBehind` hook for wrap-around props/shelters (e.g., `cardboard_box`).
     - `mode: "replace"` — replaces the standing body with a prop-enclosed/transformed rig (e.g., `laundry_basket` with the real character's face clipped inside slanted holes and waddling with the rig's stride).
   - **Multi-Cut & Weather Support**: `multi_rig` scenes can optionally define `"cuts": [{ id, label, start, end, background, occlusionMasks, compositing, weather }]` so one storyboard shot seamlessly cuts across locations and weather (e.g., `"weather": { "type": "rain", "intensity": 1.0, "puddleRipples": [[x, y], ...] }`).

6. **Organic Turnaround Rule (Full Volume — Never Cardboard Flip or Squish)**
   - Place turnaround keyframes (`right` ↔ `left`) on **planted pivot beats** (arrive in original facing → brief 0.18–0.24s pivot interval to new facing → accelerate out) so characters never moonwalk backwards mid-sprint.
   - `engine/turnaround.js` MUST preserve full chunky Bluey volume (`|fx| >= 0.96`, never horizontally squished/"gepeng"), bridge `right ↔ left` through `front`/`back` on multi-angle packs, preserve facing sign `fx` on camera glances (`left → front → left`), trigger 2-frame turn-blinks when blink sprites exist, and drive continuous 2.5D cylindrical `yaw` (`-1..+1`).
   - For true Bluey-style non-flip head turns, character packs can optionally provide separated facial & ear layers (`torso_body`, `ear_far`, `ear_near`, `eyes`, `eyes_blink`, `mouth_smile`/`snout`); `engine/actor_drawer.js` automatically slides those layers across the cylindrical head via `yaw` without flipping the body.

---

## 2. Modular Engine Architecture Map

Keep every JS file **small, single-responsibility, and acyclic**. Pure math/evaluation modules MUST remain **100% DOM-free** so Node's built-in test runner executes them directly without a browser.

| Module | Pure / DOM-free? | Responsibility |
| --- | --- | --- |
| `engine/math.js` | Yes | C2 easing (`smootherstep`, `plateauC2`), `sampleSmoothTrack`, 2D bone matrices (`makeBoneLocalMat`, `matMul`, `matTransform`). |
| `engine/turnaround.js` | Yes | Organic turnaround kinematics: auto `front`/`back` bridge synthesis, symmetric facing preservation, head-lead/hip-lag torso twist, turn-blink, pivot foot lift, arm tuck, tail follow-through. |
| `engine/path.js` | Yes | World projectors (`createWorldProjectors`) & path evaluators (`static`, `loop_and_approach`, `keyframes`). |
| `engine/rig.js` | Yes | Forward kinematics (`evaluateRig`), expression & motion-arc schedules (`getExpressionAtTime`, `showMotionArcsAtTime`). |
| `engine/toycar.js` | Yes | Specialized IK hand/foot contact solver for `toycar_natural`. |
| `engine/props.js` | Partial (`createPropEvaluator` is pure) | Declarative scene prop tracks, bone attachment, and prop drawing. |
| `engine/camera.js` | Yes | Pure camera evaluator (`static`, `push_in` logarithmic zoom, head tracking, bokeh). |
| `engine/multi_rig.js` | Yes | Multi-character cast evaluator (`createMultiRigEvaluators`), `proportionOverrides` merging, HUD inspection (`inspectMultiRigFrame`). |
| `engine/skinning.js` | Canvas 2D | Textured mesh & strip skinning for torso, arms, legs, and tail. |
| `engine/assets.js` | Browser Fetch/Image | Async image & JSON loader for single-rig and `multi_rig` scenes. |
| `engine/compositing.js` | Partial (`buildActorFilterString` is pure) | Cel-multiply & FK foot shadows, `source-atop` lighting, occlusion masks, sun beams, scene atmosphere. |
| `engine/accessories/index.js` | Yes (registry) | Pluggable registry (`registerAccessory`, `getAccessory`, `getAccessoryMode`, `listAccessories`). |
| `engine/accessories/*.js` | Canvas 2D | Standalone bone-tracked accessory modules (`granny_glasses.js`, `laundry_basket.js`, etc.). |
| `engine/actor_drawer.js` | Canvas 2D | Unified rigged character body & held-prop drawer shared by single-rig and multi-rig modes. |
| `engine/renderer.js` | Canvas 2D | Thin `PuppetStageRenderer` orchestrator + `buildContactSheet()`. |
| `engine/studio_player.js` | Browser DOM | Interactive UI player controller (manifest loader, FPS-paced loop, scrubber, keyboard shortcuts, Contact Sheet modal). |
| `engine/hallway_cast.js` | Shim | Backwards-compatible re-exports only. Do not add new logic here. |

---

## 3. How to Add a New Scene or Accessory

### A. Adding a New `multi_rig` Scene (`archive/rig-gambar-legacy/scenes/<project>_shotXX.json`)
```json
{
  "id": "ep02_shot01_example",
  "title": "Shot Example — Multi-Rig Cast",
  "mode": "multi_rig",
  "character": "references/characters/bluey/character.json",
  "background": "project/showcase/backgrounds/living_room.jpg",
  "width": 1920,
  "height": 1080,
  "fps": 30,
  "frameCount": 300,
  "qaFrames": [1, 45, 90, 135, 180, 225, 270, 300],
  "rendering": {
    "meshSkinning": true,
    "supersample": 2,
    "contrast": 0.95,
    "saturation": 0.96,
    "brightness": 1.02,
    "sepia": 0.04,
    "edgeSoftnessPx": 0.30
  },
  "compositing": {
    "celMultiplyShadow": true,
    "bodyShadowAlpha": 0.35,
    "footShadowAlpha": 0.28,
    "topLightAlpha": 0.13,
    "floorBounceAlpha": 0.17,
    "midHazeAlpha": 0.11,
    "midBlurPx": 0.45,
    "sceneGlowAlpha": 0.075
  },
  "occlusionMasks": [],
  "actors": [
    {
      "id": "bluey_lead",
      "label": "Bluey",
      "character": "references/characters/bluey/character.json",
      "depth": "front",
      "accessory": null,
      "start": 0.0,
      "end": 10.0,
      "path": {
        "mode": "keyframes",
        "interpolation": "smooth",
        "keyframes": [
          { "t": 0.0, "x": 420, "y": 960, "scale": 1.25, "view": "right" },
          { "t": 5.0, "x": 1480, "y": 960, "scale": 1.25, "view": "right" }
        ]
      },
      "choreography": {
        "preset": "custom",
        "strideWorld": 1.15,
        "runs": [[0.0, 0.2, 4.8, 5.0]]
      },
      "expressions": [[1, "torso_smile"]]
    }
  ]
}
```

### B. Adding a New Pluggable Accessory
1. Create `archive/rig-gambar-legacy/engine/accessories/<my_prop>.js`:
   ```js
   export const myPropAccessory = {
     id: "my_prop",
     mode: "overlay", // or "replace"
     render(ctx, { torsoImg, images, pathState, R, projectors }) {
       // Draw in actor-local world coordinates using projectors.wx, projectors.wz, projectors.PPU
     },
   };
   ```
2. Import and call `registerAccessory(myPropAccessory)` inside `archive/rig-gambar-legacy/engine/accessories/index.js`.
3. Reference `"accessory": "my_prop"` inside any actor in `archive/rig-gambar-legacy/scenes/*.json`.
4. Add a unit test asserting `hasAccessory("my_prop")` in `archive/rig-gambar-legacy/test/engine.test.mjs`.

---

## 4. Storyboard & Scene Authoring Rules (MANDATORY)

Use the scene format of the target player. The `multi_rig` schema, sprite paths and Editor Rig instructions below apply to archived Canvas scenes.

All newly created or revised films MUST follow [MOVIE_DIRECTING_STANDARD.md](docs/animation-production/MOVIE_DIRECTING_STANDARD.md). It is the shared opening, camera, continuity, acting, color, sound and QA standard for every AI agent. A scene may override an individual choice only when the user or storyboard asks for it; keep the reason visible in the beat sheet.

### Dialogue-driven scenes

Untuk film Rumah Halo di Three.js, gunakan struktur `cast`, `panels`, `camera`, `attention` dan `transcript` dari `project/showcase/tools/production/perang-kue.json`. Ikuti prinsip penceritaan dan verifikasi di bawah. Jalur sprite, `character-full.json`, skala dan nama suara Canvas di bawah hanya berlaku pada pemutar lama.

Whenever the user provides a dialogue **transcript** (with or without an existing storyboard brief) and asks an AI agent to generate or update a storyline and `scenes/<project>_shotXX.json`, follow this exact pipeline so the animation, timing, acting, and camera match the storyboard:

1. **Parse the Transcript Into Numbered Dialogue Beats**:
   - Break the transcript into ordered beats with `speaker`, `actorId`, Indonesian `text`, emotional subtext, and explicit `start` / `end` timecodes (estimate ~11–14 Indonesian characters/second, plus `0.35–0.65s` reaction/breath pauses between turns).
   - Keep every `transcript[]` item (`id`, `cutId`, `actorId`, `speaker`, `voiceName`, `voiceStyle`, `start`, `end`, `text`) strictly synchronized with `cuts[].id` and `actors[].id` so `engine/acting.js` (`evaluateFacePerformance`) opens mouths cleanly during active speech and closes them during pauses.

2. **Build a Storyboard Beat Sheet Before Writing Scene JSON**:
   - Map every transcript beat into a clear storyboard table before authoring keyframes:
     `| Cut ID | Timecode (s) | Location / Background | Camera Framing (zoom + focus) | Cast & Depth (mid/front) | Blocking / Path Keyframes | Choreography & Triggers | Micro-Expression (brows + gaze) | Props / Weather |`
   - Maintain visual story continuity across cuts:
     - Respect 180-degree screen direction (`view: "left"` ↔ `"right"`) across cut boundaries.
     - Place `left` ↔ `right` turnarounds on planted pivot beats (`0.18–0.24s`), never mid-sprint.
     - Define `occlusionMasks` matching foreground doorways, desks, or furniture wherever actors use `"depth": "mid"`.
     - Ensure every cut physically advances the narrative beat (establishing entrance → dialogue/reaction → physical payoff/prop beat → closing beat).

3. **Select Modular Full-Rig Character Packs & Respect Official Gender/Size Canon**:
   - Always assign `"character": "characters/<name>/character-full.json"` for the **9 ready modular full-rig characters**, and NEVER invert canonical sizes or genders:
     - **Scale rule**: `large` (`~1.15–1.20`), `medium` (`~0.95–1.00`), `small` (`~0.68–0.74`) at standard foreground distance.
     - **Visual gender rule (Opsi A)**: Female packs set `profile.eyelashes: true` & `profile.blush: true` (rendered automatically by `engine/modular_actor.js`); male packs keep `eyelashes: false`.
     - **Official Character Canon**:
       - `bambang` (`character-full.json`): Male · Large (`1.18`) · Layered face · Voice `Charon`
       - `belang` (`character-full.json`): Female · Medium (`0.98`) · Layered face · Bulu mata & blush · Voice `Kore`
       - `bobol` / Oren (`character-full.json`): Female · Small (`0.72`) · Layered face · Bulu mata & blush · Voice `Puck`
       - `cupi` (`character-full.json`): Female · Medium (`0.96`) · `dynamicComposite` (heterochromia) · Bulu mata & blush · Voice `Kore`
       - `ido` (`character-full.json`): Female · Small (`0.70`) · `dynamicComposite` · Bulu mata & blush · Voice `Puck`
       - `ireng` (`character-full.json`): Male · Medium (`1.00`) · `dynamicComposite` · Voice `Charon`
       - `poncat` (`character-full.json`): Male · Medium (`1.00`) · `dynamicComposite` · Voice `Fenrir`
       - `pontu` (`character-full.json`): Female · Medium (`0.96`) · `dynamicComposite` · Bulu mata & blush · Voice `Zephyr`
       - `popo` / Pupu (`character-full.json`): Female · Small (`0.70`) · `dynamicComposite` · Bulu mata & blush · Voice `Puck`
       - *(Upcoming full-rig canon)* `pobi` & `pobo`: Twin Male · Small (`0.70`)
   - Reserve legacy `character.json` only for packs without a `character-full.json` (e.g., `bluey`). Never invent uncalibrated paths or procedural vector characters.

4. **Direct Bluey-Style Micro-Expressions & Staggered Body Acting**:
   - Enable `"acting": { "enabled": true, "eyeLeadSec": 0.10, ... }` on every speaking/reacting actor.
   - Drive `acting.gaze` toward `{ "target": "actor:<otherId>" }` during conversation/listening and `{ "point": [x, y] }` or `{ "dir": [dx, dy] }` for props/offscreen beats.
   - Choose `acting.brows` moods strictly from `BROW_MOOD_PRESETS` (`neutral`, `happy`, `shy`, `smug`, `cheeky`, `focused`, `excited`, `curious`, `surprised`, `warm`, `relaxed`, `skeptical`, `worried`, `sad`, `angry`, `laugh`):
     - **Important**: Use `worried` (with `torso_worried`) for concern, confusion, or hesitation — it preserves upright ears, live gaze eyes, and zero teardrops. Use `sad` / `torso_sad` / `torso_crying` **ONLY** when the storyboard explicitly calls for crying or tears.
     - Use `shy`, `smug`, `cheeky`, and `happy` for Bluey/Bingo-style curved lower-lid cheek squints and asymmetric eyebrows on playful, bashful, or warm beats.
   - Layer staggered `acting.triggers` (`alert_look`, `lean_in`, `point_gesture`, `nod_ack`, `write_stroke`, `turn_greet`, `offer_present`, `hop_settle`, `warm_laugh`, `desk_hunch`, `chest_tuck`, `open_explain`, `weight_shift`, `sofa_vault`, `sofa_climb`, `tumble_flop`) on dialogue accents, thought beats, and listener reactions, respecting held props (`writes`, `carries`, `cradles`, `deskHoldTurn`). Standing dialogue/thought beats should use planted-foot weight shifts (`hip_x` counter-lean) and posture contrast (`desk_hunch` -> `chest_tuck` / `open_explain`) rather than rigid static torsos. For acrobatic furniture entries (`sofa_vault`, `sofa_climb`, `tumble_flop`), pair with `choreography.lounges` 6-tuple `[a, b, c, d, leanDeg, hipTiltDeg]` (e.g. `-38` deep sofa recline, `-80` flat chaise lie-down) so root `hip_deg` rotates cleanly without breaking foot grounding elsewhere.

5. **Storyboard-Matched `qaFrames` & Verification**:
   - Set `qaFrames` to cover at least one representative frame per cut plus peak emotion, turnaround, prop-contact, and dialogue moments, then inspect via Contact Sheet.

### Scenes driven by physical acting and sound

1. Map the initial state, cue, visible reaction, and final pose in the storyboard. Give every camera cut a purpose. Use the established character pack and background palette, and identify which parts of the character support its weight.
2. Keep cuts, actor keyframes, lighting cues, and soundtrack timing on the same scene clock. Check the actor on both sides of each cut. When changing illustrated pose artwork, align contact points across the change and check that the moving parts can be edited in the rig.
3. Test the scene in the interactive player with sound, inspect the key frames in a contact sheet, and verify the audio track in the delivered video when the scene includes sound. For manual single-actor scenes, verify the timeline opens via **Impor proyek** in Editor Rig.

Use the [Movie Creation guide for Puppet Studio](.agents/skills/movie-creation/references/puppet-studio.md#contoh-produksi-popo-terbangun-karena-petir) and the [Popo storyboard](references/storyboards/popo_tidur_petir.md) for a complete example.

---

## 5. Legacy Kanban coordination

Only for separate, explicitly assigned legacy Kanban work (see `WORKFLOW_TEAM.md`). The current animation production follows the sequential checkpoint above.
- **Shot Animators** edit only assigned scenes under `project/movie-generator/scenes/three/` or the assigned Blender scene.
- Coordinate shared catalog, engine and manifest changes with the Studio Lead. Preserve other workers’ edits.
- Preserve Shots 01–04 when maintaining `archive/rig-gambar-legacy/engine/`.

---

## 6. Mandatory Verification Checklist Before Finishing Any Task

Every AI agent MUST run and pass all checks after the final edit:
1. **Blender** — from `blender/`, run `python -B -m unittest discover -s test -p "test_*.py"` with Python 3, NumPy, Node.js and `ffprobe` on PATH.
2. **Web projects** — from `project/showcase/`, run `npm run test:all`, `npm run lint` and `npm run build`. `npm test` runs showcase tests and `npm run test:movie` runs the sibling movie-generator tests. Add coverage for new functions, scenes and accessories.
3. **Visual QA** — for visual changes, inspect rendered `qaFrames` across key storyboard beats. For Poncat Castle, run `node project/movie-generator/tools/ido-parkour.mjs castle poncat` from the repository root with Playwright and Chrome available. Check for the following issues.
   - Grounded contact shadows (no floating feet)
   - Seamless hip/limb joins (no gaps on non-Bluey packs)
   - Accurate doorway/furniture occlusion masks
   - Cohesive color temperature and architectural scale between characters and background.
