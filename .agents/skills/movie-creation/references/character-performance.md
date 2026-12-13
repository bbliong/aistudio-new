# Akting dan gerak karakter

## Pose yang punya berat

1. Identifikasi bidang tumpuan di awal dan akhir beat. Untuk tidur atau rebahan, periksa panggul, sisi badan, pipi atau kepala, dan anggota tubuh yang menyentuh sofa. Untuk berdiri, periksa telapak, keseimbangan panggul, dan apakah berat berpindah saat satu kaki diangkat.
2. Bentuk siluet pada pose utama. Pisahkan tangan yang melakukan sesuatu dari tumpang tindih yang menyembunyikan aksi. Pilih sudut kepala dan bahu yang membantu penonton membaca maksudnya.
3. Susun pose sebelum, saat, dan sesudah aksi. Atur lintasan sendi dan jarak antarframe agar terlihat ada berat, dorongan, serta pelepasan tegangan. Gunakan ease yang lebih lembut di awal dan akhir gerak rileks. Aksi cepat seperti kedut telinga dapat menyerang cepat dan settle lebih lambat.
4. Pertahankan volume bentuk karakter dan ketebalan anggota tubuh selama deformasi. Periksa sambungan leher, bahu, pinggul, dan ekor pada pose ekstrem dan pose transisi.
5. Letakkan bayangan kontak pada permukaan yang sama dengan tumpuan. Bedakan perubahan siluet dari perpindahan posisi badan secara keseluruhan.

## Membuat adegan tenang terasa hidup

- Tentukan satu lapisan yang konstan dan satu peristiwa yang dapat dibaca. Untuk tidur, beri ritme napas pada bagian badan dan satu respons kecil seperti telinga berkedut atau telapak mengendur.
- Letakkan napas pada tulang atau mesh lokal area punggung, dada, atau perut yang relevan dengan sudut pandang. Redam pengaruhnya di pangkal tumpuan, bagian kepala yang bertumpu, ujung telapak penahan, serta sendi yang sedang diam.
- Pertahankan baseline berat tubuh saat menambah gerak. Cari satu arah deformasi yang masuk akal. Pada karakter rebahan, napas dapat menaikkan lengkung punggung sedikit dengan area kontak sofa yang tetap menempel.
- Pakai jeda, variasi kecil antar siklus, dan fase yang berbeda antara napas dan gerak incidental. Dalam scene berulang, periksa posisi, kecepatan, fase napas, dan nada suara mendekati batas loop.
- Pecah aksi kecil menjadi pemicu, respons, dan settle. Kedutan bisa punya ancang ringan, gerak cepat, overshoot kecil, dan kembalinya telinga ke posisi nyaman. Telapak dapat melipat lalu melemas. Beri tiap gerak waktu sendiri agar bisa terbaca.
- Atur intensitas dalam piksel pada hasil tayang, selain nilai tangensial atau derajat dalam rig. Hitung ukuran relatif terhadap wajah atau telapak setelah kamera dan skala disetel. Jika aksi jatuh di bawah keterbacaan layar yang dituju, perbaiki framing atau amplitudonya.
- Inspeksi dengan kamera tetap dan pada kecepatan normal. Bandingkan frame sebelum, saat, dan sesudah aksi agar bisa menguji apakah karakter tampak hidup serta tetap punya berat.

## Mata, dialog, dan reaksi

- Pilih target pandang yang benar-benar ada di blocking atau dinyatakan offscreen. Gunakan alis, arah kepala, mulut, dan kedipan untuk mendukung maksud beat.
- Beri reaksi pendengar saat relevant. Jaga mata, napas, jeda, dan perubahan kecil pada pose selama karakter diam.
- Selaraskan mulut dengan frase suara berdasarkan timing yang terdengar. Kunci ketukan awal dan akhir ujaran, lalu lihat apakah gerak badan mendukung aksen dan jeda.
- Saat ekspresi tidur harus konsisten, cek state mata dan mulut di setiap cut, keyframe, dan perubahan pose. Kedutan atau perpindahan telapak dapat muncul dengan mata tetap tertutup.
- Untuk perubahan pandang, mata dapat mulai lebih dulu sebelum kepala mengikuti. Pakai jarak waktu yang sesuai dengan perhatian dan emosi.

## Rig, drag point, dan mesh

- Gunakan rig yang sudah tersedia jika bisa mencapai siluet target dan mempertahankan bagian tubuh modular yang diperlukan. Kenali hierarki pivot, skala lokal, proporsi, dan arah sumbu sebelum mengubahnya.
- Letakkan atau kalibrasikan pangkal joint pada sendi visual. Pakai kontrol FK untuk orientasi bertingkat dan kontrol IK atau target dunia saat posisi ujung anggota tubuh harus terjaga.
- Pertimbangkan ilustrasi pose khusus bila memutar sprite berdiri menghasilkan anatomi atau ekspresi yang janggal. Ikat mesh atau bagian art ke kontrol rig yang sesuai dengan pose referensi. Peta tiap kontrol ke lokasi terlihat pada pose tersebut.
- Pada mesh art khusus, berikan falloff halus di batas pengaruh. Cek garis wajah dan jari saat telapak berubah. Saat menggerakkan telinga, pusatkan pengaruh di telinga yang dipilih dan jaga posisi alis serta mata.
- Jika ada tumpuan, ukur posisi tumpuan dan bagian yang bergerak pada frame yang sama. Tumpuan harus tetap dalam toleransi yang masuk akal untuk ukuran tayang. Uji kontrol yang ditarik melalui editor dan melalui playback ekspor.
- Pakai snapshot pose di cut dan pertahankan waktu absolut aksi ketika beberapa shot melihat aksi yang sama.

## Diagnosis cepat

| Gejala | Periksa terlebih dahulu | Perbaikan yang bisa diuji |
| --- | --- | --- |
| Terasa seperti gambar diam | Kamera diam sesaat dan bandingkan siluet pada dua fase | Tambah satu perubahan tubuh lokal yang terbaca atau dekatkan framing |
| Badan melayang | Kontak permukaan, fase root, dan bayangan | Kunci titik tumpuan, pindahkan napas ke badan atas, tempelkan bayangan |
| Napas tampak seperti goyangan | Apakah rig root atau semua anggota tubuh ikut berubah | Batasi pengaruh mesh ke torso dan redam di batas sendi |
| Gesture kaku | Jarak antarkey, lintasan sendi, dan hold | Atur ease, arc, timing, serta settle sesuai aksinya |
| Sekunder mengganggu ekspresi | Apakah semua bagian bergerak serempak | Pisahkan timing dan utamakan fokus beat |
| Terasa reset saat cut | Waktu animasi, root, mata, dan properti | Sambungkan state dari akhir shot sebelumnya dan pakai fase aksi yang sama |

Rujukan untuk staging, timing, anticipation, follow-through, dan overlap. [Toon Boom · Prinsip Animasi](https://helpcentre.toonboom.com/hc/en-ca/articles/57087608774931-About-the-12-Principles-of-Animation)
