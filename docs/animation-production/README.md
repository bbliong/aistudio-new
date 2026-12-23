# Spesifikasi produksi animasi v1.0 · Imajinasi Naoki

**Keputusan proyek** — fokus ke `naoki-senyum-ke-jahil-3d.glb` dan 11 kucing Halo `<id>_showcase.glb`. Dua puluh satu varian kucing Meshy [disimpan sementara](../../not_used/meshy-cats/README.md). Berlaku untuk pekerjaan baru. Film lama tetap bisa dibandingkan hingga penggantinya lolos tinjauan.

**Hasil yang dicari** — tanpa suara dan balon ucapan, penonton menangkap tiga hal. Ido merasa tersisih. Naoki menyadarinya dan berubah pikiran. Ido ragu sejenak sebelum menerima ajakan. Keputusan karakter harus terlihat dari tatapan, perpindahan berat, jeda dan respons lawan main.

| Baca sesuai tugas | Fungsi |
|---|---|
| [Daftar aset dan sidik jari](roster.json) | Kondisi awal yang terbaca dari file lokal. Belum ada karakter yang dinyatakan lolos produksi. |
| [Kontrak teknis](CONTRACT.md) dan [templat profil](profile.template.json) | Cara mengadaptasi model apa pun, batas Blender dan pemutar, pemeriksaan per aset. |
| [Estafet antaragen](RELAY.md) | Urutan tiket, bukti selesai dan pemulihan sesi. Status terkini ada di [checkpoint AGENTS.md](../../AGENTS.md#checkpoint-aktif--imajinasi-naoki). |
| [Aturan repositori](../../AGENTS.md) | Sumber aturan proyek. Spesifikasi ini melengkapi alur Blender, Showcase dan Movie Generator yang aktif. |

## 1. Titik awal dan dampaknya

| Bukti di repositori | Perubahan yang harus dikerjakan |
|---|---|
| [Showcase](../../project/showcase/showcase-karakter.html) memiliki varian Jahil. [Konfigurasi film](../../project/movie-generator/scenes/three/naoki-imajinasi.json) masih menunjuk `naoki_final.glb`. [Pemuat film](../../project/movie-generator/engine/naoki_imajinasi.js) menyaring mesh berdasarkan `NaokiMeshyBody` dan `DonorTangan`. | Buat jalur pilot dengan profil Jahil. Lepas asumsi nama mesh hanya di jalur baru. Mengganti URL saja berisiko menyembunyikan tubuh, tangan atau wajah. Tampilkan ID varian dan hash yang benar-benar dimuat di laporan. |
| Jahil memiliki 8 mesh, 7 skin berisi 34 joint per skin, 43 nama morph unik dan 14 klip internal. Nama joint Mixamo bisa muncul berulang. | Petakan hierarki, koordinasi antar-skin, waktu aktif mesh transisi, mata, bentuk senyum dan jahil. Uji tiap fase dari depan dan samping. Jumlah joint bukan jumlah kontrol unik. |
| Setiap kucing Halo memiliki satu skin 54 joint dan 30 nama morph unik. Nol klip internal wajar karena pustaka berada di luar model. | Audit tiap individu meski jumlah joint sama. Validasi telinga, alis, ekor, mata, bulu mata, rongga mulut dan telapak. Lindungi warna, ukuran, proporsi serta ciri khas seperti mata Cupi. |
| Terdapat 154 klip di `halo_showcase_anims`, 81 di `halo_face_anims` dan 688 di `naoki_meshy_raw_anims`. Jumlah ini menghitung entri berkas. | Inventarisasi track yang benar-benar bergerak dan kompatibel. Klip dengan track badan dan wajah harus dipisah atau sengaja digunakan sebagai pose penuh. Simpan FBX asli. Utamakan klip yang relevan dengan cerita. |
| [Sutradara episode](../../project/movie-generator/engine/naoki_episode.js) dapat memilih klip dari pustaka wajah sebagai badan pada shot 1, 6, 8, 12, 17, 20, 22, 23, 24, 26, 27. Ada rotasi berulang pada grup, tatapan dari sisi layar, jendela bicara 0,25–2,57 detik dan potongan seragam. | Pisahkan aksi tubuh, ekspresi, target tatapan dan kontak. Hilangkan ayun otomatis pada jalur baru. Tulis keputusan per aktor di data adegan dan waktu dialog yang mengikuti audio. |
| [Generator Jahil](../../blender/tools/build_naoki_jahil_base.py) menunjuk sumber di folder pribadi. Nama `Naoki.blend` saja belum membuktikan kesamaan dengan GLB pilihan. | Identifikasi sumber asli, parameterkan input/output, rekam versi Blender dan langkah ekspor. Buktikan bisa dibangun ulang tanpa folder pribadi. Pertahankan GLB pilihan sebagai pembanding. |

## 2. Urutan produksi

1. **Kunci acuan.** Gunakan roster dan folder kerja yang sama saat berpindah agen. Buat pembanding pose netral, ekspresi dan gerak dari depan, tiga perempat dan samping. Catat isu yang sudah ada sebelum ada perubahan.
2. **Buktikan jalur lengkap pada tiga karakter.** Naoki untuk pengendalian banyak skin dan interaksi tangan, Ido untuk perubahan emosi halus, Popo untuk aksi cepat dan kontras komedi. Kerjakan perbaikan sekecil yang dibutuhkan berdasarkan bukti deformasi.
3. **Uji adegan mahkota.** Kerjakan pose kunci tanpa efek, tinjau siluet, lalu tambah transisi, tatapan, ekspresi, suara dan sentuhan akhir. Jika adegan gagal dibaca, perbaiki dulu sumber masalahnya sebelum memperluas pekerjaan.
4. **Terapkan pada sembilan karakter berikutnya.** Gunakan kontrak yang sama. Salin metode, ukur kembali panjang anggota badan, bobot kulit, batas sendi dan karakter wajah masing-masing.
5. **Migrasi 30 shot.** Buat versi adegan terpisah. Dahulukan 22–27, lalu 17–21 dan 28–30, kemudian 1–16. Periksa kembali seluruh episode secara berurutan, termasuk sambungan 16/17, 21/22 dan 27/28. Pertahankan dialog dan urutan storyboard. Pilot tidak otomatis menambah durasi film. Buat edit 30 detik dan versi panjang dari sumber waktu yang sama dengan pemilihan momen berbeda, hindari mempercepat semua gerak sekaligus.

## 3. Pilot usulan · 18 detik, 30 fps, 540 frame

Ini potongan uji bebas dari momen 22–27. Dalam episode lengkap, pertahankan peran Cupi dan Ireng. Waktu lokal mulai nol, interval berakhir eksklusif. Nomor QA mulai satu. Kamera dan dialog final mengikuti rekaman.

| ID / detik | Kamera dan posisi | Aksi, tumpuan dan respons | Wajah, suara dan properti | Frame QA |
|---|---|---|---|---|
| P1 · 0–2,4 | Lebar ruang keluarga. Popo dekat tengah, Ido di bantal kiri, Naoki kanan. | Popo mendarat, menahan momentum, menoleh. Ido tetap meringkuk. | Telinga Ido bereaksi sebentar pada sorak lalu turun. Suara ruangan mereda. | 1, 36, 72 |
| P2 · 2,4–5,2 | Dekat Ido dari tinggi mata, keramaian jauh di belakang. | Telapak menarik ujung bantal. Bahu menutup, ekor membungkus, jeda setelah menghela napas. | Lirik kelompok, lalu tunduk. “...aku di sini saja.” Air mata hanya jika mengikuti shot 22. | 73, 105, 144, 156 |
| P3 · 5,2–7,4 | Balik ke Naoki, arah pandang konsisten ke kiri. | Gelak terputus. Tahan pose, lalu geser berat ke kaki yang menyangga langkah. Popo ikut diam belakangan. | Mata bergerak dahulu, kepala mengikuti, senyum mengecil. Pandang Ido, mahkota, lalu Ido lagi. | 157, 175, 199, 222 |
| P4 · 7,4–10,6 | Ikuti dua langkah dari samping lalu turun sejajar Ido. | Naoki mengerem, menekuk pinggul dan lutut, bertumpu pada lutut dan satu kaki. Kedua tangan membawa mahkota. | Ido mengintip tanpa langsung tersenyum. Bunyi langkah berhenti sebelum bicara. | 223, 254, 289, 318 |
| P5 · 10,6–14,4 | Dua karakter dalam satu bingkai. Tangan dan atas kepala terlihat. | “Ido raja pertama!” Naoki menawarkan, menunggu anggukan, menurunkan mahkota, melepas lalu menarik tangan. | Ido menatap benda lalu mata Naoki. Kunci awal mahkota di tangan, pindah ke kepala saat kontak sekitar 13,2 detik. | 319, 356, 395–399, 432 |
| P6 · 14,4–18 | Dekat Ido lalu buka untuk reaksi Naoki dan Popo. | Ido memeriksa mahkota, telinga naik tak serempak, dada membuka, senyum muncul, lalu Popo bersorak. | “Aku raja!” Jaga hening sejenak sebelum jawaban. Naoki lega setelah melihat respons. | 433, 458, 488, 520, 540 |

**Tinjauan kreatif.** Putar kamera tetap tanpa teks, musik atau goyangan kamera. Minta peninjau yang tidak membaca naskah menyebut siapa tersisih, kapan Naoki menyadarinya dan kapan Ido menerima. Catat frame yang membingungkan. Ulangi dengan audio dan kamera final. Tolak jika semua tersenyum sejak awal, berubah serentak, atau hanya properti dan kamera yang menjelaskan perubahan.

## 4. Kriteria pribadi untuk 12 karakter

Tugas berikut adalah tes akting yang diusulkan untuk episode ini. Identitas mengikuti desain asli. Skala katalog di JSON adalah catatan kondisi awal. Poncat dan Pontu tercatat 0,70 di katalog sedangkan acuan ukuran `AGENTS.md` adalah 1,00 dan 0,96. Periksa tinggi tampak berdampingan dan normalisasi model sebelum mengubah angka.

| Gelombang | Karakter | Bukti tambahan yang wajib dilihat |
|---|---|---|
| Pilot | Naoki | Senyum → jahil → khawatir → lega, berlutut dan memasang mahkota. Tangan tetap utuh pada Macarena, Gangnam Style, silang dada dan lengan di atas kepala. |
| Pilot | Ido | Menutup diri → penasaran → percaya diri. Telinga, kelopak dan arah tatapan ikut berubah sebelum senyum. Mahkota tetap menempel saat menoleh. |
| Pilot | Popo | Melontarkan ide, bersiap, menyambar, berlari, berhenti dan menengok. Periksa dua telinga saat klip berganti dan ekspresi tetap aktif. |
| A | Cupi | Menarik lengan Naoki dan menunjuk Ido dengan tangan berbeda. Dua warna mata dan bulu mata terbaca saat kedip. |
| A | Ireng | Menenangkan dengan jeda, tatapan dan angguk kecil. Mata dan siluet bulu gelap terbaca di latar terang maupun redup. |
| A | Belang | Melangkah percaya diri lalu melirik saingan. Uji kontak kaki, senyum satu sisi dan aksesori kacamata. |
| B | Bambang | Menahan berat tubuh besar sebelum berpidato, mengangkat dagu, membuka mulut lebar lalu mengembuskan napas. |
| B | Bobol | Tidur, terkejut sebentar lalu tertidur lagi. Perut bernapas, pipi dan telapak tetap bertumpu. |
| B | Poncat | Menjaga gerbang sambil menggeser tumpuan dan membuka tangan. Gunakan rig Halo aktif. |
| C | Pontu | Menyambut di bantal seberang dengan jeda dan pose yang dibedakan dari Poncat. |
| C | Pobo | Menyendok dan menawarkan sup. Tangan menyangga mangkuk, sendok tidak menembus wajah. |
| C | Taytay (`pobi`) | Joget dengan aksen yang jelas, meniru lalu mendahului reaksi Pobo. Bedakan waktu, arah pandang dan siluet kedua kembar. |

**Kontinuitas pemeran.** [Katalog](../../project/showcase/engine/showcase_catalog.js) memakai nama layar Taytay untuk ID `pobi`. Gunakan ID itu untuk profil, berkas dan track. Pertahankan nama Taytay dalam dialog, label dan kredit, termasuk di [episode](../../project/movie-generator/scenes/three/naoki-episode.json) shot 5 dan 11.

## 5. Definisi selesai

- **Aset siap animasi** jika bisa diekspor ulang, dimuat sendiri dan berpasangan, lolos pose ekstrem, ekspresi, kontak, dialog serta tes pribadi. Bukti Blender dan GLB disertakan bersama profil, daftar klip lulus dan batas yang diketahui.
- **Shot siap tayang** jika hasil ekspor akhir, termasuk cahaya, bayangan kontak, warna, fokus kamera, kesinambungan, suara dan waktu reaksi sudah ditinjau pada kecepatan normal dan frame kritis. Tes otomatis hanya menutup bagian teknis.
- **Rilis** jika semua 12 profil disetujui, semua 30 shot diperiksa, setiap pengecualian punya pemilik dan tidak ada masalah yang mematahkan cerita, identitas atau kontak. Simpan versi lama dan daftar hash untuk pemulihan.
