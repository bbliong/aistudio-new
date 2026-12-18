# Shorts Vertikal 9:16, Lip-Sync DSP, Auto SFX, dan Caption

Panduan profil **Shorts 9:16 (`1080×1920`)** untuk Puppet Studio 2D. Gunakan profil ini hanya ketika pengguna meminta format vertikal cepat (YouTube Shorts, Reels, TikTok); untuk cerita naratif widescreen bergaya *Bluey* (`1920×1080`), tetap ikuti ritme natural pada [Storyboard, kamera, dan kontinuitas](storyboard-camera.md).

## 1. Lima Pola Cerita Shorts

Jika pengguna meminta ide cerita cepat dari satu kalimat, tawarkan pilihan variasi lintas pola berikut sebelum menulis naskah penuh:

1. **Rule as Rescue Tool (Aturan sebagai alat penyelamat)**: Kota/rumah punya aturan aneh yang terlihat setiap kali aksi tertentu terjadi (`kecil → efek kecil`, `besar → efek besar`). Saat krisis terjadi, tokoh memakai versi paling jujur dari aturan tersebut untuk menyelamatkan keadaan, ditutup *callback* lucu.
2. **Greedy Troublemaker**: Tokoh menyalahgunakan celah kata-kata aturan hingga melampaui batas, lalu satu pertanyaan membalikkan kata aturan itu menjadi konsekuensi terhitung.
3. **Fear for Wrong Reason**: Pendatang baru melihat kebiasaan aneh di pembuka, tidak sengaja melanggar aturan, lalu terungkap bahwa hal yang ditakuti ternyata tidak berbahaya.
4. **Dark Twist (Kids-Safe)**: Pacing kalimat panjang dan tenang, tokoh melanggar batas dengan sengaja untuk mengungkap alasan aturan dibuat — tanpa kekerasan atau adegan melukai.
5. **Cliffhanger**: Kejadian berhenti tepat di puncak eskalasi dengan satu baris pemantik rasa penasaran.

## 2. Aturan Naskah, Pacing, dan Framing 9:16

- **Target jumlah kata**: `kata ≈ detik × 4.3` untuk narasi cepat (~250 wpm; contoh `30 detik ≈ 130 kata`, `40 detik ≈ 170 kata`). Untuk dialog antar-karakter Indonesia di scene 2D, jaga sekitar `11–14 karakter/detik` ditambah jeda napas `0.3–0.5 detik`.
- **Hook < 3 detik**: 3 detik pertama wajib langsung memperlihatkan premis/aksi pada karakter (bukan latar kosong).
- **Ritme cut**: potong per frasa (`1.0–1.8 detik` per shot), hindari menahan satu framing statis melebihi `2.5 detik`, dan variasikan *wide / medium / close-up* antar cut.
- **Konfigurasi kanvas 9:16**: set `"width": 1080`, `"height": 1920`, dan `"backgroundFit": "cover"` (atau `"backgroundPanX": 0..1`) bila memakai latar `1920×1080` agar latar ter-crop proporsional dan tidak gepeng.
- **Zona aman caption**: tempatkan wajah karakter di **setengah atas hingga tengah (`~30–56%` tinggi frame)** agar tidak tertutup caption di area `60–72%` tinggi frame (`yRatio: 0.66`), maupun angka besar `bigWords` di sepertiga atas (`~22%` tinggi frame).

## 3. Pipeline Audio Lip-Sync, Caption, Auto SFX, dan Pre-Render Check

1. **Lip-sync DSP dari audio nyata (`tools/analyze_mouth.mjs`)**:
   - Jalankan `npm run analyze:mouth -- --audio <path.wav|mp3|m4a> --inject-scene <scenes/shot.json> --actor <actorId>` untuk mengekstrak `[open, wide, round]` per frame via filter *biquad* (`200–900 Hz` vs `2200–5500 Hz`) dan menyuntikkan `mouthOpen`, `mouthWide`, `mouthRound` ke `transcript[]`.
   - Baik karakter berlapis maupun `dynamicComposite` (`drawCompositeJaw`) serta mulut bulat/lebar akan otomatis mengikuti gelombang audio.
2. **Caption Kata-per-Kata (`captions`)**:
   - Aktifkan blok `"captions": { "enabled": true, "wordsPerChunk": 2, "yRatio": 0.66, "keywords": [...], "bigWords": [...] }` di JSON scene untuk menyorot kata kunci berwarna kuning dan memunculkan angka/kata penting ukuran besar di atas frame.
3. **Auto SFX & Mixer (`autoSfx: true` + `sfxCues`)**:
   - Aktifkan `"autoSfx": true` (serta opsional `"music": "..."`, `"musicVolume": 0.12`, `"sfxCues": [{ "t": 1.2, "name": "pop" }]`) di JSON scene.
   - `npm run render:chrome` otomatis menjadwalkan efek dari `assets/sfx/` (`whoosh` saat pindah lokasi, `click`/`pop` saat aktor masuk atau terkejut, `camera`/`snap`/`break` saat `bigWords`, dengan jarak minimum `0.18 detik`), menulis `out/<id>/sfx-plan.json`, dan melakukan *mixing* FFmpeg ke MP4.
4. **Pre-Render Geometry Check (`npm run check:scene`)**:
   - Sebelum render MP4, jalankan `npm run check:scene -- --scene <scenes/shot.json> --strict` untuk memastikan tidak ada `EMPTY_SHOT`, `OUT_OF_FRAME`, `CAPTION_COLLISION` (wajah tertabrak caption), maupun `ACTOR_OVERLAP`.
