# Dari atlas ke rig Blender

## Sumber dan urutan transformasi

Mulai dengan [Popo_Halo.blend](../../../../blender/characters/popo/Popo_Halo.blend) di samping empat PNG aslinya. File ini sudah memiliki mesh, bobot, kontrol, driver, pose, kamera dan klip. Alur ini memerlukan sumber Popo yang utuh. File model, rig 3D, animasi 2D dan varian dalam `popo/halo/` punya fungsi berbeda. Bila sumber hilang, pulihkan sumber yang kompatibel dari proyek sebelum menjalankan generator.

Urutan di [build.py](../../../../blender/tools/halo_cats/build.py) menentukan apakah corak dan kontrol tetap selaras.

1. `bake()` membuat dua atlas pada scene terpisah. Setelah itu buka ulang sumber untuk setiap ID agar perubahan karakter sebelumnya tidak terbawa.
2. Pada frame 1, ganti armature ke REST dan perbarui view layer. Terapkan `silhouette()` sebelum `uv_and_color()`. Dengan begitu proyeksi menggunakan bentuk final tanpa distorsi animasi.
3. Kembali ke POSE, perbarui view layer lalu pasang `makeup()` dan aksesori. Pertahankan hubungan modifier, bone, shape key dan target driver.
4. Terapkan profil ke rig, beri nama sesuai karakter dan bentuk induk skala. Setel jalur gambar relatif, pilih rig di Pose Mode dan simpan ke folder karakter.
5. `poses.py` merender enam aksi aset sementara NLA dimatikan di memori. Skrip membuka kembali file asli sebelum menyisipkan thumbnail. Tunggu sampai selesai sebelum menyunting file yang sama.

## Atlas dan outline

[coats.py](../../../../blender/tools/halo_cats/coats.py) memakai bidang desain 1024 × 1024 dengan titik nol di kiri atas. Atlas RGB 2048 × 2048 menggunakan dua piksel per unit. Untuk berpindah dari contoh piksel PNG ke koordinat desain, bagi kedua koordinat dengan dua. Di mesh, koordinat tekstur adalah `(u / 1024, 1 - v / 1024)`. Jangan membalik V dua kali.

`paint_uv(name,x,y,z)` menerima posisi REST `(ob.matrix_world @ v.co) * 200`. Pada mesh simetris, `.L` berada di X positif dan `.R` di X negatif. Periksa tampak depan dan tiga perempat sebelum menyimpulkan sisi dari ilustrasi yang mungkin dicerminkan.

| Bagian | Titik atau proyeksi pada peta desain |
| --- | --- |
| Telinga .R dan .L | Pusat x sekitar 95 dan 305. Sisi belakang memakai sampel tetap pada z 482. |
| Kepala dan pipi | `u=200+1.13*x`, `v=305+1.13*(440-z)`. Waspadai bercak yang berlanjut ke pipi. |
| Lengan .R dan .L | Pusat x sekitar 470 dan 600. Gunakan batas pergelangan untuk membuat kaus kaki. |
| Kaki .R dan .L | Pusat x sekitar 743 dan 887. Cek garis jari sesudah mengganti warna telapak. |
| Badan | `u=184+1.26*x`, `v=675+1.26*(222-z)`. Rumbai dada punya wilayah terpisah. |
| Ekor | `u=443+1.26*((-x-22)*0.69+(y-53)*0.72)`, `v=579-z`. Hitung ulang posisi corak setelah perubahan lengkung. |
| Sampel material 09–12 | (900,660), (777,671), (183,738), (760,804). Pertahankan warna pada titik yang dibaca node Combine XYZ. |

Gunakan `box` untuk blok, `oval` untuk bintik dengan dua radius dan sudut dalam radian, serta `painted` untuk kontur tertutup Catmull–Rom. Urutan pemanggilan mengatur tumpukan. Hindari garis batas yang berhenti tepat pada jahitan UV. Proyeksi kepala dan torso mengabaikan y sehingga bagian depan dan belakang bisa berbagi warna. Jika tanda harus eksklusif pada satu sisi, pisahkan koordinat loop wajah terkait dan alokasikan wilayah atlas yang tidak terpakai.

Render warna memakai emission, transform Standard dan konversi sRGB lewat `rgba()`. Generator merender ulang geometri yang sama dengan warna `inks` atau fallback `ink` untuk `Body_Outline.png`. Bila garis hilang pada bulu gelap, periksa pasangan warna itu sebelum mengubah ketebalan mesh. Simpan PNG mata dengan kapitalisasi tepat. Material mata dikecualikan dari proyeksi tubuh.

## Ekor, pipi dan aksesori

- **Tebal seperti Popo atau Bobol.** Pertahankan jumbai ekor. Cek faktor tinggi opsional untuk Pobi, Pobo, Poncat, Pontu dan Cupi. Bedakan jumbai ekor `SM_Ekor` dari `SM_Rumbai` di dada.
- **Ramping seperti Belang dan Ireng.** Di [details.py](../../../../blender/tools/halo_cats/details.py) tambahkan ID ke kelompok ramping di `silhouette()`. Sembunyikan jumbai di viewport dan render. Ubah juga predikat `slim` dalam [render.py](../../../../blender/tools/halo_cats/render.py) agar tes memeriksa bentuk yang diinginkan. Pertahankan jumlah dan urutan verteks. Sumber saat ini memakai sepuluh cincin, masing-masing 32 verteks pada ekor utama.
- **Kecil melengkung seperti Ido.** Selain kelompok ramping, gunakan pilihan Ido untuk ketiga nilai `radii`, `spine` dan `f`. Untuk menambah varian sejenis, gunakan satu kondisi bersama bagi ketiga pilihan itu. Menyalin hanya radius mengubah ketebalan tanpa mengikuti lengkung.
- **Pipi dan dada.** Periksa faktor pipi di `silhouette()`, daftar penyembunyian `SM_Rumbai` dan aturan `Bintik` di `uv_and_color()`. Bila menambah ID ke daftar dengan kamus faktor, isi juga nilai dalam kamus. Pasang aksesori mengikuti contoh `bell()` dan panggil dari `customize()` khusus bagi pemiliknya. Cek apakah aksesori mengikuti tulang saat menoleh dan melompat.

## Mata dan ekspresi

Untuk heterokromia, tiru Cupi dengan menyalin material per sisi setelah normalisasi vektor pandangan, lalu pasang ke slot pertama `SM_Mata.L` atau `SM_Mata.R`. Pastikan mata karakter lain tidak berubah. Warna melalui material tidak akan ikut ketika yang diserahkan hanya PNG.

Blush diproyeksikan ke `SM_Kepala` dengan ray cast dan mengikuti induk `Kepala`. Bila proyeksi gagal setelah perubahan pipi, periksa titik awal dan posisi hit. Bulu mata memakai shape key dari masing-masing mata melalui driver. Cek kelopak kiri dan kanan terpisah saat berkedip.

Untuk ekspresi baru seperti tatapan menyipit, pelajari [ekspresi Naoki](../../../../blender/tools/naoki_v2/expression.py) sebagai contoh konsep kontrol 0–1. Inventarisasi shape key, material dan driver **pada mata kucing** terlebih dahulu. Pertahankan Basis dan urutan verteks. Buat target pada mata dan alis sesuai anatomi, beri kontrol di rig, lalu kurangi pengaruh bentuk mata dengan faktor `1 - kedip_sisi` jika kedua bentuk saling menimpa. Ikutkan bulu mata pada target yang sama. Uji nilai 0, 0,5, 1, kedipan penuh dan perpindahan pandangan. Bila ekspresi harus masuk animasi, simpan kurva di aksi yang diputar NLA dan cek batas loop. Simpan pose baru hanya bila diminta dan sesuaikan asumsi jumlah serta urutan aset dalam poses.py dan render.py bila jumlah pose berubah.

## Ukuran dan kontak kaki

Gunakan `profile(key)["defaultScale"]` hanya sekali pada induk skala. Rig, bayangan badan dan kontak kaki harus ikut. Driver tinggi mengompensasi skala melalui `height/sc`. Kamera individual menyesuaikan lokasi dan ortho scale. Untuk perbandingan, tempatkan induk setiap karakter pada garis lantai yang sama dalam satu scene uji dengan satu kamera tetap. Jangan samakan tinggi objek secara manual. Periksa ukuran terhadap katalog dan periksa telapak serta bayangan pada frame menapak dan melompat.
