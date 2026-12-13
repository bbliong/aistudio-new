# Art direction, warna, dan depth

## Kunci set dan proporsi

- Identifikasi aset referensi yang sudah disepakati. Ambil aturan bentuk, ketebalan garis, arah cahaya, pola bayangan, dan bahan dari beberapa frame yang mewakili proyek. Gunakan aset orisinal proyek untuk produksi.
- Pisahkan ukuran karakter di ruang cerita dari skala proyeksi akibat jarak. Bandingkan kepala, tinggi duduk atau berdiri, lebar pose tidur, dan panjang anggota tubuh dengan pintu, dudukan, meja, atau tokoh lain pada bidang yang sama.
- Letakkan kaki atau panggul pada bidang perspektif yang benar. Saat karakter berpindah bidang, ubah proyeksi dan occlusion sesuai lintasannya. Besarkan atau kecilkan kamera untuk framing setelah proporsinya masuk akal di ruang scene.
- Ukur aplikasi skala pada shot lebar dengan furnitur terlihat. Periksa lagi pada shot dekat agar wajah dan properti tetap terbaca. Rasio yang dipilih untuk satu karakter atau satu sofa adalah keputusan shot tersebut.
- Pertahankan desain karakter dan warna lokal aset. Bila satu cut membutuhkan koreksi khusus, simpan koreksi di instance aktor, cut, atau grade lokal jika proyek mendukungnya.

## Bangun depth dari beberapa petunjuk

1. **Geometri.** Tentukan bidang jauh, tengah, dan dekat berdasarkan lantai serta kedalaman set. Letakkan pintu, sofa, dan meja dalam perspektif yang sama.
2. **Tumpang tindih.** Tetapkan urutan gambar. Masking membuat tepi furnitur dapat menutup bagian subjek yang memang lewat di belakangnya.
3. **Nilai warna.** Kelompokkan terang, chroma, dan kontras berdasarkan cahaya dan fokus shot. Untuk ruang tamu pastel, dinding jauh dapat lebih terang dan lembut, sofa tengah lebih hangat, lalu sisi dudukan dan lipatan lebih gelap. Pilih arah ini sesuai pencahayaan proyek.
4. **Garis dan detail.** Pastikan garis dan detail pendukung tidak mengalihkan perhatian dari aksi. Sesuaikan kontras dekat subjek dan gunakan tekstur set secukupnya.
5. **Kontak dan ambience.** Tambahkan bayangan kontak yang pendek di bawah tubuh atau benda. Tinjau pantulan lingkungan pada bagian tubuh yang dekat dengan sofa atau lantai.

## Bangun palet dari referensi

- Ambil sampel area solid pada aset proyek untuk base, highlight, shadow, dan garis. Ambil beberapa piksel berdekatan atau median patch agar noise JPEG, antialias, dan garis tipis tidak menentukan swatch utama.
- Catat referensi, peran atau material, kedalaman, dan kode warna. Gunakan contoh material yang penting untuk adegan, seperti dinding sage, sofa koral, lantai madu, aksen toska, serta prop warna hangat.
- Saat pengguna minta **warna dengan depth yang sama**, susun satu baris warna dasar dengan lightness L dan chroma C yang sama dalam OKLCH untuk keluarga hue berbeda. Tingkat lain, seperti jauh, dekat, atau bayangan, dapat memakai L dan C masing-masing. Catat nilai L/C tiap baris agar bisa direproduksi.
- Saat pengguna meminta pilihan warna baru pada level yang sama, ubah hue atau pilih swatch lain dari baris level tersebut. Cek gamut sRGB untuk output web. Jika ada hue di luar gamut, kurangi chroma bersama untuk level tersebut bila kesetaraan merupakan bagian penting permintaan, lalu ukur ulang HEX hasil konversi.
- Anggap swatch level sebagai panduan nilai. Material masih butuh highlight, bayangan, dan bidang transisi. Pertahankan urutan terang–gelap pada satu material dan pakai gradasi terkontrol antarlevel agar bentuk tetap terlihat.
- Gunakan OKLCH untuk menyusun dan memeriksa palet. HEX RGB praktis untuk pengiriman dan input aset. Verifikasi nilai perseptual dari HEX akhir dengan toleransi konversi 8-bit yang masuk akal. [W3C CSS Color Level 4 · OKLab dan OKLCH](https://www.w3.org/TR/css-color-4/#ok-lab)

## Terapkan dan verifikasi

- Tentukan materi yang akan digeser ke palet. Gunakan grade per latar, cut, atau material jika perubahan berlaku di area tersebut. Pertahankan tekstur dan variasi luminans sumber ketika memindah rentang warnanya.
- Saat latar dipakai ulang untuk occlusion, render bagian mask dari sumber warna yang sama dengan latar yang tampil agar tepinya menyatu.
- Uji hasil wide dan close. Di wide, cek urutan bidang dan dominasi subjek. Di close, cek warna kulit atau bulu, percampuran dengan sofa, detail mata atau telapak, dan garis perbatasan mask.
- Animasikan kontak dan warna sesuai cahaya scene. Kalau karakter tampak mengambang, cek dahulu elevasi pose, bayangan kontak, dan masking furnitur. Kalau sulit dibaca, cek apakah nilainya terlalu dekat dengan set di belakangnya.
- Saat beberapa shade perlu dibandingkan, tampilkan dengan ukuran chip yang sama dan label level, material atau hue, serta nilai HEX. Simpan data yang dipakai renderer bersama palet bila format proyek mendukungnya.
