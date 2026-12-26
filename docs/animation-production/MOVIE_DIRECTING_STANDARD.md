# Standar Directing Film Puppet Studio

Standar wajib untuk semua AI dan pembuat film yang mengerjakan scene baru atau revisi di `project/movie-generator/` dan `project/showcase/tools/production/`. Instruksi pengguna dan storyboard yang sedang dikerjakan menentukan isi cerita. Standar ini menjaga cara cerita difilmkan tetap konsisten.

## Acuan wajib film 3D Rumah Halo

**Contoh yang disetujui pengguna** — [Perang Kue r248](http://127.0.0.1:4175/tools/production/perang-kue.html?v=248) menerapkan format [Gendong Bayi r244](http://127.0.0.1:4175/tools/production/gendong-bayi-bluey.html?dub=244&v=244) pada cerita dan pemeran berbeda. Kecuali ada arahan khusus pengguna, jadikan keduanya acuan seri. Buka kedua film, baca [naskah kamera r244](../../project/showcase/tools/production/gendong-bayi-bluey.json), [pengarah adegan r244](../../project/showcase/tools/production/gendong-bayi-bluey.js) dan [pemutar bersama](../../project/showcase/tools/production/halo-movie-player.js). Jika server belum berjalan, jalankan `npm run preview:studio` dari `project/showcase/`.

1. **Pemeran.** Kunci nama, peran dan profil sebelum animasi. Gunakan profil karakter seri di `production/reviews/kungfu-bluey/<id>_profile.json` dan cocokkan `characterId` serta `revision` dengan `<id>_bluey` dan `bluey01`. Masukkan `rig` pada setiap entri cast. Bila aset tak cocok, laporkan nama yang bermasalah. Dilarang mengganti diam-diam dengan model katalog r003. Periksa siluet, aksesori, pupil dan kelopak pada setiap pemeran.
2. **Pembuka tetap.** Pasang `"opening": "rumah-halo-r244"`, `world.house = "pin_home"`, panel exterior dan slot kamera pertama 0–5 detik. `mountHaloMovie` membaca lintasan asli dari r244. Pertahankan tampak depan, langit pagi, enam burung, FOV 43°, gerak mendekat dan audio pagi. Tidak ada pemain, tulisan judul, percakapan, antarmuka atau penanda di dalam gambar. Potong tepat detik 5 ke lokasi aksi.
3. **Warna dan ruang.** Pakai pemutar bersama dengan bentuk halaman r244, kanvas 1280×720, 24 fps, kontrol di luar gambar, opsi orbit dan subtitle. Pertahankan lokasi World Generator dalam 3D, gaya pagi, sRGB, NoToneMapping, cahaya, material, pantulan mata dan lensa kedalaman yang sama. Untuk dapur pakai `kitchen_sunny` dan fungsi `props` agar properti film lama tidak terbawa. Jangan mengganti latar dengan gambar datar atau menambah filter global.
4. **Penyutradaraan.** Buat urutan insert benda, tatapan, lawan bicara, reaksi dan wide sesuai peristiwa. Setiap entri kamera berisi waktu, posisi dan target awal/akhir, FOV dan nama. Gunakan detail dekat 24°, dialog sekitar 33–39° dan aksi 41–46° sebagai titik awal. Ukur ulang terhadap wajah dan telapak pemain baru. Perpindahan fokus mengikuti objek atau wajah yang sedang menjelaskan cerita. Tahan kamera ketika reaksi harus terbaca.
5. **Akting.** Gunakan `gendong-gaze.js` untuk mata independen. Isi `attention` setiap pemeran, hitung posisi objek dan kepala sesudah semua pose disampel, lalu panggil `trackEyes`. Pupil berpindah selama 125 ms dan kepala menyusul pada 140–470 ms lewat `headFollow`. Pilih ekspresi kelopak dari katalog melalui `gendong-lids.js`, jadwalkan kedip per pemeran, ikuti dengan alis, mulut, telinga dan berat badan. Sinkronkan mulut dengan naskah atau waktu kata bila ada rekaman.
6. **Periksa hasil.** Bandingkan pembuka pada detik 2,4 dengan r244, lalu cek mata, fokus, kontak dan perubahan shot pada kecepatan normal dan saat memilih waktu secara acak. Simpan lembar gambar, daftar shot dan status audio. Jangan membawa dialog atau trek sulih suara r244 ke cerita lain.

### Cara membuat episode berikutnya

1. **Cocokkan peran.** Tulis nama dalam naskah → karakter proyek → profil → ciri visual. Contoh r248 memakai Oren → Bobol jingga berpita ungu, Mochi → Cupi putih berkalung hati, Kuro → Ireng hitam. Pemetaan ini khusus Perang Kue. Periksa profil, GLB, pustaka gerak dan ekspresi yang tersedia untuk pemeran episode baru. Tampilkan semua pemain dalam satu gambar untuk memeriksa identitas sebelum mengatur kontak dan kamera dekat.
2. **Catat asal komponen.** Buat tabel kecil berisi benda atau karakter, sumber, status dipakai ulang/disesuaikan/dibuat baru dan alasan. Cari di World Generator, panggung dan episode terdahulu dahulu. Tambahkan bentuk 3D hanya jika dibutuhkan cerita dan belum ada yang cocok. Pisahkan jumlah desain dari jumlah salinan, partikel dan mesh. Jangan menimpa model sumber untuk menambahkan efek sesaat.
3. **Pisahkan data film dari pemutar.** Di `project/showcase/tools/production/` buat berkas dengan nama episode baru. Ikuti [halaman](../../project/showcase/tools/production/perang-kue.html), [data adegan](../../project/showcase/tools/production/perang-kue.json), [arah panggung](../../project/showcase/tools/production/perang-kue.js) dan [pose](../../project/showcase/tools/production/perang-kue-pose.js) r248. Panggil `mountHaloMovie` dari modul bersama. Isi `speakers`, `direct`, `props`, `soundtrack`, `renderKey` dan `readyKey` untuk episode itu. Gunakan nama akses render yang unik. Pertahankan tautan film lama.
4. **Pilih ruang sebenarnya.** Pemutar saat ini memosisikan interior langsung di dapur. Mengubah nama `world.kitchen` saja tidak memindahkan panggung. Untuk ruangan lain pasang lokasi World Generator yang sesuai, ukur letak lantai dan bidang kontak, lalu cek lewat orbit. Pertahankan perilaku dapur pada dua acuan.
5. **Susun akting dan kamera bersama.** Ikuti perubahan perhatian. Contoh r248 menunjukkan ceri → lirikan Bobol → respons Ireng → lemparan → wajah Cupi → sapuan krim → balasan → tawa berantai. Gunakan pola sebab, reaksi dan konsekuensi untuk cerita baru. Versi sulih suara r254 berdurasi 50 detik dengan jeda 1,1 detik setelah benturan. Ukur rekaman 1� dahulu dan perpanjang shot untuk memberi ruang tatapan, diam dan respons. Jangan mempercepat dialog. Tentukan jumlah shot dan jeda berdasarkan adegan.
6. **Periksa dan serahkan.** Ikuti bagian 7. Sertakan tautan putar, waktu reaksi penting, daftar shot dan status audio. Nyatakan mana yang baru ada teks, efek, musik atau rekaman suara. Bila memodifikasi modul bersama, putar kembali kedua film acuan.

### Kontrak pemutar dan kontak 3D

- Susun setiap shot sebagai `[mulai, akhir, posisiAwal, posisiAkhir, targetAwal, targetAkhir, {fov:[awal,akhir], name}]`. Posisi dan target berupa `[x,y,z]`. Waktu dalam detik, berurutan dari nol sampai durasi film tanpa celah. Buat `qaFrames` yang mencakup setiap shot. Satu panel bisa memerlukan beberapa shot.
- Di fungsi yang dikembalikan `direct`, panggil `updateStage` dan sembunyikan properti cerita selama exterior. Pada interior, evaluasi pose semua pemain, kontak dan posisi benda, kemudian hitung tatapan. Untuk setiap peran mulai `attention` dengan `[0, target]`. Pastikan setiap target menunjuk ke peran atau posisi dunia 3D yang tersedia saat itu. Jadwalkan reaksi pendengar secara terpisah.
- Pilih cuplikan gerak yang sesuai lebih dahulu. Gunakan `solveTwoBoneIK` untuk kontak spesifik, `sampleLids` dengan jadwal per karakter dan `applySpeechVisemes` untuk gerak mulut. Periksa arah nilai kedip pada profil. Pastikan bulu mata ikut menutup dan pupil tetap terlihat saat melirik.
- Saat digenggam, benda mengikuti titik di jari atau telapak. Hitung posisi lepas pada waktu yang pasti, lalu gerakkan benda di ruang dunia. Tempelkan noda ke tulang yang terkena. Hitung dari waktu absolut agar maju, mundur dan putar ulang menghasilkan kontak yang sama.
- Kembalikan `Vector3` dunia untuk fokus khusus atau `null` untuk fokus kamera. Pada `gendong-lens.js`, nilai `undefined` mengaktifkan perpindahan fokus mainan ke Bambang pada detik 24,5–29,1. Hindari membawa fokus itu ke film baru.

### Inventaris contoh Perang Kue r248

| Kelompok | Asal dan keputusan |
|---|---|
| Pemain | Tiga profil dan GLB yang sudah ada di `production/reviews/kungfu-bluey/`. Tidak ada GLB, rig atau berkas Blender karakter baru. Koreksi lapisan mata Bobol berlaku saat pemutaran. |
| Kota, rumah dan dapur | Dipakai ulang dari World Generator melalui `buildFull3DTownWorld` dan `buildFull3DHaloHouse`. |
| Burung, meja kayu, teko ungu dan pemanggang hijau | Dipakai ulang dari [panggung r244](../../project/showcase/tools/production/gendong-bayi-stage-bluey.js). Fungsi `props` melepas spons, mainan dan bayangan keduanya dari panggung ini. |
| Properti baru | [perang-kue.js](../../project/showcase/tools/production/perang-kue.js) membentuk piring saji, kue berlapis dengan irisan yang bisa dilepas (`cakePart`), cupcake (`cupcake`) dan ceri bertangkai (`cherry`) langsung di Three.js. Kue utuh dan irisannya memakai pembuat yang sama. |
| Efek baru | `mess` menempelkan krim dan ceri ke pemain. `sprays` menjadwalkan tujuh cipratan, `rubble` menaruh 62 remah atau noda di lantai dan `shadows` menambahkan bayangan kontak. `volley` memakai ulang bentuk makanan untuk sembilan benda terbang. |
| Arahan khusus episode | Gerak tubuh, jadwal ekspresi, target tatapan, lintasan lemparan, cut dan efek suara disusun untuk cerita ini. Pemutar, pencahayaan, lensa, katalog kelopak dan perhitungan tatapan dipakai bersama. |

Bandingkan pembuka pada 2,4 detik, lirikan dan kedip Bobol sekitar 13 detik, reaksi Cupi pada 14,45–15,25, kontak jari pada 20,4 serta tawa bergantian pada 31–35. Lihat [daftar shot](../../production/reviews/perang-kue/r246/shot-list.md) dan [sampel visual](../../production/reviews/perang-kue/r246/shots.png) jika tersedia. Folder bukti bernama `r246` meskipun revisi persetujuan adalah r248.

## 1. Kunci cerita sebelum membuka timeline

Tulis satu kalimat perubahan cerita: **siapa menginginkan apa → pemicu → reaksi → hasil akhir yang terlihat**. Ubah storyboard menjadi beat sheet sebelum membuat JSON, pose, atau render. Setiap beat harus memiliki tujuan visual, subjek perhatian, perubahan pose, reaksi lawan main, properti, dan waktu.

Simpan tabel shot dengan kolom berikut:

| Shot/beat | In–out | Tujuan dramatis | Framing, sudut, gerak kamera | Blocking & kontak | Arah pandang | Ekspresi/aksi tubuh | Properti & suara | Frame QA |
|---|---|---|---|---|---|---|---|---|

Catat naskah dan batasan pengguna sebagai keharusan. Jangan menambah konflik, karakter, dialog, atau audio yang bertentangan dengan naskah.

## 2. Bentuk opening yang sengaja dirancang

Film seri Rumah Halo mengikuti pembuka tetap di atas. Untuk film lain, opening memberi konteks sebelum dialog utama.

- Mulai dengan establishing shot yang memperkenalkan lokasi, waktu, cuaca atau suasana, dan skala ruang. Bila ruang menjadi bagian cerita, tampilkan geografi sebelum close-up.
- Beri penonton satu detail yang mengundang perhatian pada konflik atau lelucon. Tahan cukup lama agar detail dikenali.
- Pilih opening tanpa karakter, karakter masuk ke frame, atau karakter sudah ada. Pilihan harus membantu cerita, bukan sekadar mengisi durasi.
- Pakai title card hanya jika sesuai dunia scene. Jika dipakai, gunakan judul singkat dan waktu layar cukup untuk dibaca.
- Buat perpindahan dari opening ke beat pertama terlihat: masuk ke medium, pan ke pemeran, reveal properti, atau cut pada gerak yang punya alasan.
- Jangan mulai film tepat pada dialog atau pose aksi puncak kecuali pengguna meminta cold open.

## 3. Tata bahasa kamera

Setiap shot harus menyebut ukuran framing, sudut, subjek, posisi kamera, target pandang, dan gerak dari awal sampai berhenti. Gerak kamera wajib punya alasan cerita.

| Shot | Kegunaan | Pemeriksaan |
|---|---|---|
| EWS/WS | Membuka dunia, geografi dan hubungan pemain | Lokasi serta seluruh pemain penting terbaca |
| LS/MLS | Aksi tubuh dan jalur gerak | Tumpuan, properti, dan siluet masuk frame |
| MS | Dialog, gesture, interaksi properti | Tangan yang beraksi tidak tertutup |
| MCU/CU | Emosi dan reaksi | Mata, alis dan mulut cukup besar untuk dibaca |
| Insert/ECU | Kontak atau petunjuk kecil | Penonton sudah tahu letak objek itu di ruang |

- Gunakan perubahan ukuran yang jelas antarshot. Hindari enam panel dengan kamera, jarak, tinggi, dan komposisi yang sama.
- Establishing shot boleh diam untuk membaca lokasi. Gunakan dolly, truck, pan atau tilt untuk reveal, mengikuti tindakan, menambah tekanan, atau mengalihkan fokus.
- Catat posisi dan target awal/akhir, durasi gerak, ease, focal length/FOV, serta momen berhenti. Dolly mengubah perspektif; zoom mengubah FOV. Jangan menyamakan keduanya.
- Gerakan kamera tidak harus ada di setiap shot. Ketika aksi atau ekspresi sudah kuat, tahan kamera agar penonton sempat membacanya.
- Pertahankan sumbu 180 derajat, arah layar, eyeline, dan posisi relatif pemain. Jika sumbu berubah, tunjukkan perpindahan lewat shot netral atau gerak kamera yang terlihat.
- Sisakan headroom, ruang gerak, dan batas aman untuk gerak terlebar. Jangan memotong wajah, tangan, kaki tumpuan, atau objek penting di puncak aksi.
- Hindari kamera melewati dinding, meja, karakter, dan properti. Pastikan parallax berasal dari ruang 3D, bukan gerak crop yang membuat set meluncur.

## 4. Blocking, aksi dan ekspresi

Gerak kartun punya sebab, persiapan, aksi utama, dampak, follow-through, dan settle. Susun key pose sebelum mengisi gerak penghubung.

- Tetapkan koordinat panggung kiri/kanan, foreground/midground/background, titik tumpu, jalur masuk/keluar, dan posisi properti sebelum animasi.
- Jaga properti pada ruang yang sama. Tangan yang memegang atau melempar harus bertemu objek pada frame kontak. Periksa frame sebelum, saat, dan sesudah kontak.
- Bedakan karakter dengan timing, amplitude, pusat berat, dan cara bergerak. Jangan membuat semua karakter bereaksi pada frame yang sama.
- Reaksi berlapis: mata mendahului kepala, alis menyusul, lalu bahu/torso dan tangan. Saat mendengarkan, karakter tetap hidup dengan pandangan, napas, telinga, ekor atau perubahan berat yang kecil.
- Ekspresi perlu berpindah melalui state yang jelas, misalnya santai → curiga → sadar → kaget → lega. Jangan menahan satu nilai morph sepanjang beat bila cerita berubah.
- Gunakan blink yang termotivasi. Hindari kedipan bersamaan semua karakter pada momen penting.
- Gerak besar memerlukan anticipation dan recovery. Impact diberi kontak yang terbaca serta hold seperlunya; slow motion atau freeze hanya jika naskah menghendakinya.
- Squash/stretch mendukung arah dan berat, tidak mengganti anatomi atau menyebabkan anggota tubuh menembus meja, badan, atau properti.
- Jangan mengandalkan subtitle untuk menjelaskan reaksi yang tidak tampak pada pose atau kamera.

## 5. Warna, cahaya dan kedalaman

- Tentukan bidang warna di belakang wajah dan properti penting. Jaga keterbacaan siluet dan kontras lokal.
- Gunakan temperatur cahaya yang mendukung waktu dan lokasi. Interior hangat boleh tetap memiliki fill yang cukup agar bulu terang tidak hilang dan bulu gelap tidak menyatu dengan set.
- Bentuk kedalaman melalui foreground, karakter, set tengah, latar, bayangan kontak, overlap, perspektif, dan fokus. Jangan menambah dekorasi yang merebut perhatian dari aksi.
- Pertahankan desain, warna, proporsi dan revisi aset karakter yang disahkan di `AGENTS.md` atau registry. Catat ID serta revisi model di scene JSON.

## 6. Dialog dan suara

- Sinkronkan ucapan, subtitle, ekspresi, gesture, shot dan SFX pada satu jam scene.
- Beri jeda napas dan reaksi. Dialog anak dapat cepat, tetapi tetap menyediakan ruang untuk pendengar bereaksi.
- Gunakan persona dan voice ID dari `production/registry/personalities.json` bila sulih suara diminta dan layanan telah diotorisasi. Jangan membuat atau mengirim audio baru tanpa permintaan/otorisasi yang sesuai.
- Tulis ambience, musik dan SFX dalam beat sheet. Jangan meniru lagu atau soundtrack berhak cipta; untuk musik baru gunakan generator audio yang disediakan.
- Bila preview hanya berisi visual/subtitle, labeli audio sebagai belum tersedia. Jangan menyebut render final.

## 7. Pemeriksaan dan serah-terima

- Buka scene melalui player yang akan dipakai penonton. Scrub opening, satu beat tenang, dialog, perubahan emosi, kontak properti, aksi puncak, dan penutup.
- Tonton playback normal. Periksa pula frame pertama dan terakhir tiap cut, bukan hanya contact sheet.
- Periksa empat masalah utama: cerita terbaca tanpa suara; kamera punya variasi dan alasan; emosi terlihat pada ukuran tayang; kontak/occlusion tidak glitch.
- Simpan beat sheet, JSON scene, bukti frame penting, dan status audio. Catat model serta revisinya.
- Jangan menandai scene selesai bila belum pernah dibuka di player atau bila frame QA memperlihatkan kegagalan yang menutupi cerita.

## Checklist singkat

1. Apakah opening memperkenalkan dunia dan fokus sebelum aksi utama?
2. Apakah tiap shot punya tujuan dramatis, ukuran yang tepat, dan gerak kamera yang beralasan?
3. Apakah arah layar dan eyeline konsisten?
4. Apakah ada anticipation, aksi, impact, recovery, dan reaksi lawan main?
5. Apakah ekspresi berubah bertahap dan terbaca tanpa subtitle?
6. Apakah semua properti benar-benar kontak dengan tangan/permukaan?
7. Apakah warna, cahaya, foreground, dan depth mendukung pemain?
8. Apakah opening sampai payoff sudah diputar dan dicek pada player target?
