# Studi gerak untuk Popo dan karakter lain

Ada 65 klip dari koleksi Yoga Ball lokal, 8.739 frame pada 25 fps dan 351 penanda pose visual. [Katalog](klip.json) menyimpan lokasi relatif, jumlah frame, fokus tokoh, pose yang terlihat dan arahan untuk rig. Video tetap di drive asal. Waktu dihitung sejak awal tiap klip. Audio tidak dianalisis.

## Cari contoh dan buka pemutar

Untuk langsung melihat hasilnya, [putar delapan gerakan Popo](../../../characters/popo/studi-gerak/Popo_Studi.mp4) atau [buka daftar Action Blender](../../../characters/popo/studi-gerak/README.md). Di penampil lokal, pilih **Hanya yang ada Popo** dan tekan **Putar**. Nomor F di atas Popo mengikuti timeline gabungan 24 fps. Angka di daftar pose mengikuti timeline lokal sesuai `--fps` dan `--awal`. Di luar rentang pose, Popo menahan frame terdekat sementara referensi terus berjalan.

Dari root repositori, gunakan Python 3.11 tanpa paket tambahan.

```powershell
python tools/studi_gerak.py --cek --html
Start-Process -FilePath (Resolve-Path out/gerak65/index.html).Path
python tools/studi_gerak.py menunjuk
python tools/studi_gerak.py 47 --fps 24 --awal 101
```

Buka HTML langsung dari disk agar browser bisa membaca berkas lokal. Klik penanda untuk melihat pose, lalu gunakan −1 dan +1 untuk memeriksa frame di sekitarnya. Mode ulang membatasi pemutaran dari penanda pertama sampai terakhir. Matikan untuk melihat konteks. Jika video pindah, buat ulang dengan `--folder "D:/lokasi/dataset-bluey-65clip" --cek --html`. Data pose tetap bisa dicari lewat terminal tanpa video.

## Latihan fisik untuk rig

Setelah menjalankan `--cek --html`, buka [pemutar latihan](../../../out/gerak65/gerak-fisik.html) atau [CSV 24 fps](../../../out/gerak65/latihan-24fps.csv). Pemutar membuka klip 52. Cari nomor klip untuk melihat semua latihan pada sumber yang sama. Setiap latihan memuat arahan rig dan batas pengamatan. Halaman **Studi gerak dan Popo** tetap memakai rentang awal untuk delapan animasi contoh.

```powershell
python tools/studi_gerak.py --latihan 15
python tools/studi_gerak.py --latihan gendong
python tools/studi_gerak.py --latihan 64 --fps 24 --awal 101
```

[Daftar latihan](latihan.json) mencakup 71 latihan dari 65 klip. Ada 42 latihan dengan 317 penanda yang ditulis untuk rentang pilihan, serta 29 latihan yang memakai kembali 155 penanda katalog awal. Total 472 penanda ini mencakup pose yang juga ada di katalog awal. Jumlah latihan menghitung fokus belajar, sehingga satu peristiwa bisa dipelajari beberapa kali.

| Latihan | Jumlah | Hal yang diperiksa pada rig |
| --- | ---: | --- |
| Lompatan | 6 | Saat kaki lepas, arah pinggul, pendaratan dan redaman |
| Angkat dan gendong | 7 | Waktu dua tangan menopang, perpindahan berat ke kaki anak |
| Benda | 10 | Jarak telapak ke permukaan, pelepasan dan laju benda |
| Tumpuan | 12 | Peralihan antara lantai, tangan, kursi, kasur dan bola |
| Langkah | 7 | Perubahan kecepatan dan beda fase antaraktor |
| Putaran | 4 | Kaki poros dan arah dada |
| Interaksi | 11 | Waktu respons tokoh kedua dan titik sentuh |
| Akting | 14 | Urutan tatapan, perubahan wajah dan gestur |

### Empat urutan untuk latihan Popo

Frame sumber dihitung dari nol. Setiap latihan memakai timeline Blender tersendiri mulai F1 atau `--awal`. Kolom `frame_bersama` menandai dua pose yang membulat ke frame yang sama. Pada 24 fps ini terjadi di klip 45 (50 dan 51) dan 52 (130 dan 131). Prioritaskan pose kontak atau puncak angkat, lalu periksa transisi ke frame berikutnya. Untuk memeriksa gerak dengan waktu asli, gunakan `--fps 25`.

1. **Lompat sendiri, 15.** Rendah pada 80–81, ekstensi pada 82, celah terhadap bayangan pada 83–86, menapak pada 87 dan menekuk lagi pada 88–90. Di Blender 24 fps, cek terutama F4, F8 dan F11. Gerak kedua berhenti di udara. Untuk tolakan menyamping lihat 54, untuk pendaratan lunak lihat 63.
2. **Menangkap benda, 18 → 56 → 27.** Pada 18, telapak mencapai bola di 13 dan dada menyusul di 16. Periksa apakah siku masih bisa menekuk. Gunakan 56 untuk perubahan arah saat tokoh kedua bergabung dan 27 untuk memutus kontak. Ketiganya latihan terpisah. Untuk benda kecil lihat 37, yang mulai memperlihatkan benda sudah di tangan pada 56. Rancang sendiri posisi awal benda, pendekatan telapak dan saat jari menutup bila adegan menampilkan pengambilan dari lantai.
3. **Mengangkat dan menurunkan, 52 → 05 → 45.** Lihat 52 untuk posisi rendah, 05 untuk menjaga anak tetap dekat dada saat bertatapan, lalu 45 untuk pengembalian beban. Di 45 kaki menapak pada 47, tangan masih menopang sampai 49 dan terbuka pada 50. Uji dari samping agar panggul anak tidak turun melewati lengan. Jalan beberapa langkah sambil menggendong perlu diuji tersendiri.
4. **Naik kursi, 60 dan 17.** Pada 60 tangan meraih pada 107–110, panggul di atas dudukan pada 117, duduk pada 119 dan tangan bebas pada 125. Di 17 kursi berputar setelah diduduki. Ikuti putaran dudukan dengan pinggul meski karakter melewati belakang sandaran.

### Menafsirkan data

Kolom `pose` berisi pengamatan visual, `batas` mencatat bagian yang hilang atau tertutup, dan `arahan` berisi usulan untuk rig. Bila `pose` tidak ada di entri latihan, alat mengambilnya dari `klip.json` berdasarkan ID. Periksa panjang lengan, telapak, letak panggul dan kontrol rig tujuan sebelum menentukan posisi. Jangan menyalin koordinat layar antarpergantian kamera.

Enam pasangan `irisan` menyimpan [ID A, awal A, akhir A, ID B, awal B, akhir B] dengan kedua ujung termasuk. Saat membandingkan 8.739 frame, sampel abu-abu 28 × 18 piksel pada rentang tersebut memiliki selisih absolut rata-rata di bawah 1,75 dari 255 untuk setiap pasangan frame berurutan. Contohnya 63 frame 100–149 dan 64 frame 0–49. Daftar ini hanya mencakup sebagian pengulangan dengan tampilan sangat mirip. Potongan yang dipangkas, berubah sudut atau disunting ulang bisa terlewat.

## Pilih contoh dari kebutuhan adegan

| Maksud | Klip | Fokus |
| --- | --- | --- |
| Menari lalu tersadar | 06, 12, 24, 25 | Bedakan akhir goyangan dari perubahan arah pandang. |
| Berputar atau melompat | 13–16, 19, 63, 64 | Lihat arah dada, profil, lepas tumpuan, busur dan redaman. |
| Melangkah dan berlari | 07, 08, 23, 38, 54–56, 59 | Bandingkan langkah samping, tangga, perspektif dan beda ukuran tubuh. |
| Bersembunyi lalu muncul | 02, 09, 20, 37, 42 | Telinga atau mata muncul sebelum tubuh. Jaga lapisan depan. |
| Duduk, merangkak atau rebah | 09, 17, 29, 31, 34, 48, 60 | Pindahkan tumpuan ke lutut, panggul, pipi atau kursi. |
| Ragu, sedih, mendengarkan, memohon | 10, 11, 30, 32, 33, 39, 41, 46 | Perhatikan arah pupil, alis dan kapan badan justru diam. |
| Mengobrol atau memberi isyarat | 22, 35, 43, 44, 47, 49–51, 58, 65 | Bagi tugas tangan, tatapan, rahang dan kedipan. |
| Mengangkat dan menenangkan | 03–05, 21, 36, 45, 52, 53, 61, 62 | Sepakati dua titik kontak dan saat berat berpindah. |
| Berinteraksi dengan benda | 01, 18, 26–28, 40, 57 | Pisahkan tubuh, benda dan titik pegangan. |

## Menerapkan hasil pengamatan

1. Pilih satu acuan badan dan satu acuan wajah yang cocok dengan maksud tokoh. Periksa kembali video pada penanda dan beberapa frame di kiri-kanannya. Angka di `pose` menunjuk sampel yang terlihat, bukan selalu awal atau akhir persis suatu gerak. `arahan` adalah usulan untuk karakter proyek.
2. Tentukan kontak utama dan arah layar dahulu. Kontrol .L dan .R mengikuti anatomi tokoh. Gunakan arah layar dari video hanya setelah memeriksa orientasi tokoh. Baca perpindahan terhadap lantai, benda dan bayangan. Pisahkan pergeseran kamera dan potongan gambar dari gerak badan.
3. Hitung frame produksi dari selisih terhadap penanda pertama. Rumusnya `awal + round((frameSumber - penandaPertama) × fpsTujuan / 25)`. Frame sumber mulai 0, Blender biasanya mulai 1. Bila dua pose jatuh di frame tujuan yang sama, utamakan titik kontak atau ubah durasi gerak. Periksa jeda di kecepatan normal.
4. Blok pose dengan proporsi karakter proyek. Tempatkan tumpuan dan tangan dulu, kemudian isi ekspresi, gerak siku, pergelangan, telinga dan ekor. Cek tampak depan dan tiga perempat agar gerak tetap terbaca saat lengan bertumpuk.
5. Untuk Blender, buka salinan versi terbaru [Popo Expressive](../../../characters/popo/bluey-motion/Popo_Bluey_Expressive.blend). Cek `Head`, `Gaze`, `IK_Hand.L/R`, `Pole_Elbow.L/R`, `Hand.L/R` dan `IK_Foot.L/R`. Generator Halo dasar tidak membawa semua kontrol tambahan. Pertahankan kelopak tambahan dari revisi terakhir dan periksa ulang ekspor GLB bila animasi berubah. Untuk Puppet Studio, gunakan jalur JSON dan rig yang berlaku di proyek. Katalog ini bukan berkas koordinat untuk `retarget_pose.mjs`.

## Contoh penerapan di 24 fps

**Klip 47, memberi petunjuk sambil berhenti.** Sumber 68, 72, 76, 88, 92, 96 menjadi F1, F5, F9, F20, F24, F28. Pada F1 kaki masih melangkah. F5 angkat siku dan buka rahang. F9 kedua kaki bertumpu dan tangan menunjuk. Pertahankan arah telunjuk sampai F20 meski mulut berubah. F24 tarik jari dan tekuk siku. F28 turunkan lengan dan kedip. Untuk Popo, naikkan `Tunjuk` hanya pada tangan aktif. Pertahankan arah ujung jari lewat pergelangan jika dada ikut berputar.

**Klip 44, kedua tangan bekerja bergantian.** Pada 1,76 detik satu tangan masih menahan benda. Di 2,24 detik tangan bebas naik ke muka. Keduanya bertemu di 2,40 detik, bergeser pada 2,56 detik dan kembali rapat di 3,04 detik. Tempatkan dua target IK pada bidang yang sama di depan dada dengan selisih kedalaman kecil. Campur `Genggam` dan `Buka` agar terlihat seperti telapak mengusap. Pisahkan siluet ibu jari. Periksa dari samping agar telapak tidak berpotongan.

**Klip 12, menahan pose sambil tersadar.** Sumber 42 sampai 52 mempertahankan kaki sisi kiri layar di udara. Mata masih tertutup pada 44 dan sudah membuka pada 46. Kunci kaki penyangga dan pertahankan kemiringan dada. Pada Popo, ubah `Kelopak Senyum` dan `Gaze` tanpa mengulang ayunan badan.

**Klip 25, melirik dan pergi.** Di sumber 13–19, kelopak bawah naik dan kedua tangan masih terangkat. Sumber 22 memperlihatkan kedip saat tangan turun. Sumber 25 mata terbuka dan langkah sudah mulai. Coba `Kelopak Bawah` dan `Squint Bawah` per mata untuk lirikan, lalu pengaturan kedip terpisah. Jangan hidupkan semua masker kelopak secara penuh bersamaan.

**Klip 52, membantu berdiri.** Sumber 118 → 122 → 126 → 130 → 134 → 142 → 146 menjadi F1 → F5 → F9 → F13 → F16 → F24 → F28. Pada F9 pastikan tangan sudah menopang, F13 tubuh anak terangkat, F16 kaki kembali turun. Kurangi pengaruh pegangan mulai F24. Selama menopang, periksa kedua rig pada frame yang sama.

## Cakupan dan batas

- Seluruh berkas didekode. Penanda dipilih lewat tinjauan visual pada sampel merata, lalu sampel lebih rapat untuk perpindahan penting. Tidak ada pelacakan sendi otomatis atau pelatihan bobot model. Posisi sendi yang tertutup perlu ditentukan pada rig tujuan.
- Kategori mengikuti gerakan yang terlihat pada rentang pilihan. Misalnya 32 memperlihatkan anak berdiri, 58 lebih berguna untuk tatapan datar, dan 65 memperlihatkan tokoh duduk sambil bicara. Gunakan 63 untuk pendaratan di kasur.
- Sebagian klip menampilkan potongan ulang. Pasangan 01/26, 23/59, 54/55 serta bagian 63/64 saling berkaitan. Jangan menghitungnya sebagai contoh independen untuk statistik atau memisahkan potongan adegan sama ke data latih dan uji.
- Untuk menambah studi, simpan jalur relatif dan ID stabil. Cek kembali penanda terhadap frame asli setelah mengganti sumber. Jalankan `--cek --html` setelah mengubah katalog. Pemeriksaan ini mencocokkan nama berkas, pasangan caption, durasi katalog dan rentang penanda. Pemeriksaan visual tetap diperlukan.
