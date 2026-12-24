# Popo · Pelajaran kungfu

Pelataran kayu di pegunungan saat pagi. Popo r016 berlatih sendiri di tengah arena. Angin dan dedaunan memperlihatkan arah serangan imajiner. Teks mengikuti mulut, tanpa audio.

## Sumber gerak Popo r016

Sebelum mengatur pose, periksa `production/candidates/popo/r016/clips.json`, pilih klip berdasarkan gerak yang diperlukan, lalu cek jangkauan sendi dan titik kontak pada model di kamera adegan. Catat kembali pilihan di `popo-kungfu.json`. Gunakan `motion` untuk waktu adegan dalam detik dan frame sumber pada 30 fps, `steps` untuk tumpuan kaki serta `impacts` untuk sinkronisasi efek dengan kepalan.

Pemain memuat klip dari `halo_meshy_all_anims.glb` melalui pemetaan rig yang sama dengan preview. Urutan ini menggunakan klip pustaka yang sudah dikonversi. Tidak ada impor FBX baru. Semua pilihan hanya berlaku untuk adegan ini, tanpa mengubah status persetujuan klip atau model.

| Gerak | Klip | Penyesuaian |
| --- | --- | --- |
| Pemanasan, persiapan dan pemulihan | Boxing_Warmup, Boxing_Practice | Telapak terbuka dan napas mengikuti dialog |
| Dua pukulan dan balasan | Punch_Combo_1, Boxing_Guard_Prep_Straight_Punch, Boxing_Practice | Pilih titik jangkauan tangan maksimum, selingi kuda-kuda |
| Elakan dan tangkisan | Stand_Dodge_3, Block1 | Pertahankan elakan samping dan arah tatapan |
| Jurus penutup | Kung_Fu_Punch | Frame 12 sampai 36, sebelum putaran menjauh |
| Mundur dan kelelahan | Walk_Fight_Back, Catching_Breath | Sesuaikan dua tumpuan dan tinggi lutut dengan proporsi kaki Popo |

Salam terakhir tetap memakai pose khusus agar kepalan kanan bertemu telapak kiri.

| Cut | Detik | Lokasi | Kamera | Pemeran | Aksi | Ekspresi | Efek |
| --- | --- | --- | --- | --- | --- | --- | --- |
| K01 · Tenang & Fokus | 0–10.8 | Pelataran | Lebar dari depan, mendekat | Popo tengah | Rendah, buka telapak, tarik napas | Tatapan lurus, kelopak turun | Daun melayang |
| K02 · Percaya Diri | 10.8–20.65 | Pelataran | Tiga perempat rendah lalu medium | Popo tengah | Pukul kanan dan kiri, tarik ke pinggang | Senyum miring, dagu naik | Garis pukulan |
| K03 · Terkejut | 20.65–28.45 | Pelataran | Geser saat elak lalu dekat | Popo tengah | Tekuk lutut, elak ke kanan, tangkis atas | Mata lebar mendahului kepala | Angin dan daun dari kanan layar |
| K04 · Marah & Berapi-api | 28.45–38.1 | Pelataran | Medium lalu lebar menyamping | Popo tengah | Kombinasi pukulan dan tangkisan, tahan jurus akhir | Alis turun, rahang kencang | Sapuan angin |
| K05 · Cemas & Kewalahan | 38.1–47.7 | Pelataran | Lebar, ikuti langkah | Popo tengah | Mundur dua langkah lalu tahan tekanan | Lirik bergantian, telinga turun | Hembusan balik |
| K06 · Sedih & Lelah | 47.7–58.35 | Pelataran | Medium perlahan mendekat | Popo tengah | Lengan jatuh, bahu turun, helaan napas | Kepala dan tatapan menunduk | Daun mereda |
| K07 · Senang & Hormat | 58.35–70 | Pelataran | Lebar lalu medium depan | Popo tengah | Berdiri tegak, satukan kepalan kanan dan telapak kiri, bungkuk | Mata kembali menatap, senyum dan kedip | Cahaya pagi |

| Dialog | Detik | Subteks | Popo |
| --- | --- | --- | --- |
| K01.1 | 0.45–4.05 | Dalam, tenang | Kunci dari kungfu sejati bukan cuma soal otot... |
| K01.2 | 4.4–6.95 | Dalam, tenang | tapi soal ketenangan pikiran. |
| K01.3 | 7.25–8.38 | Dalam, tenang | Tarik napas, |
| K01.4 | 8.85–10.48 | Dalam, tenang | rasakan alirannya. |
| K02.1 | 11–13.1 | Sedikit sombong | Coba lihat kecepatan ini! |
| K02.2 | 13.55–16 | Sedikit sombong | Dengan latihan bertahun-tahun, |
| K02.3 | 16.28–18.22 | Sedikit sombong | tidak ada serangan yang bisa |
| K02.4 | 18.24–20.4 | Sedikit sombong | menyentuhku begitu saja. |
| K03.1 | 20.92–21.62 | Spontan, terperanjat | Whoa! |
| K03.2 | 21.85–23.12 | Spontan, terperanjat | Tunggu dulu— |
| K03.3 | 23.13–25.88 | Spontan, terperanjat | dari mana datangnya serangan barusan?! |
| K03.4 | 26.14–28.14 | Spontan, terperanjat | Hampir saja kena wajahku! |
| K04.1 | 28.8–31.15 | Lantang | Oh, jadi begitu caramu bermain?! |
| K04.2 | 31.48–34.05 | Lantang | Jangan pernah remehkan jurusku! |
| K04.3 | 34.35–36.7 | Lantang | Terima serangan balasan ini— |
| K04.4 | 36.8–37.78 | Lantang | Hyaaah! |
| K05.1 | 38.36–39.38 | Terengah-engah | Aduh... |
| K05.2 | 39.48–41.07 | Terengah-engah | kuat banget tenaganya! |
| K05.3 | 41.47–43.62 | Terengah-engah | Kuda-kudaku mulai goyah, |
| K05.4 | 43.88–47.32 | Terengah-engah | gimana caranya aku membalikkan keadaan ini? |
| K06.1 | 48.16–49.06 | Pelan | Huh... |
| K06.2 | 49.6–52.09 | Pelan | sepertinya latihanku selama ini |
| K06.3 | 52.1–54.08 | Pelan | memang belum cukup. |
| K06.4 | 54.51–57.85 | Pelan | Mungkin aku belum siap jadi seorang master. |
| K07.1 | 58.75–60.84 | Hangat dan tulus | Haha, tapi tidak masalah! |
| K07.2 | 61.26–63.59 | Hangat dan tulus | Kekalahan hari ini adalah |
| K07.3 | 63.6–65.76 | Hangat dan tulus | guru terbaik untuk besok. |
| K07.4 | 66.12–68.54 | Hangat dan tulus | Terima kasih untuk latihannya! |
