# Editing, suara, render, dan QA

## Dari storyboard ke animatic

- Susun panel atau blocking render pada timeline dengan durasi aktual. Gunakan dialog, jeda, gerak penting, dan ruang baca untuk menentukan titik potong.
- Dalam film dengan footage, cocokkan coverage dengan beat. Amankan orientasi ruang, aksi penentu, dan reaksi yang dibutuhkan edit. Catat di mana take perlu memiliki awal aksi dan ekor yang cukup untuk menyambung.
- Dalam animasi, preview pose dan kamera lebih dulu. Review timing dan fokus dengan render cepat, lalu perhalus mesh, cahaya, ekspresi, dan efek berdasarkan titik yang benar-benar tampil.
- Tonton animatic tanpa suara untuk melihat apakah staging menyampaikan aksi, lalu dengan audio untuk menguji napas, jeda, dialog, dan ritme. Pakai gambar final hanya ketika diperlukan untuk menilai keputusan yang tergantung pada detail.

## Susun gambar dan suara

- Tetapkan asal waktu dan FPS proyek. Bedakan timecode yang terlihat pada editor, waktu real dalam detik, dan indeks frame renderer. Verifikasi frame terpisah bila berpindah dari sistem satu-based ke nol-based.
- Saat menyambung rangkaian gerak, cek arah layar dan posisi aksi di akhir/awal cut. Cek frame sebelum serta sesudah cut saat menilai kontak tangan, kedipan, dan perubahan target pandang.
- Beri tiap shot cukup waktu untuk satu aksi, reaksi, atau pengungkapan yang jelas. Gunakan start, perubahan, dan akhir yang terasa disengaja. Untuk loop, cek sambungan akhir–awal baik pada gambar maupun suara.
- Pisahkan dialog, ambience, SFX, dan musik secara logis agar waktunya bisa diperiksa. Bedakan awal ucapan dari antisipasi atau reaksi badan. Gunakan room tone dan jeda sesuai lokasi serta maksud shot.
- Jika transisi butuh kesinambungan audio, pertimbangkan prelap suara dari shot berikutnya atau ekor suara dari shot sebelumnya. Cocokkan intensitas dan arah suara dengan apa yang penonton lihat atau dengar dari luar frame.
- Saat ada subtitel, cek sinkronisasi awal dan akhir cue serta ruang baca di rasio keluaran. Gunakan suara, font, dan aset yang diizinkan untuk proyek.

## Review yang membedakan jenis masalah

| Pemeriksaan | Bukti yang dicari |
| --- | --- |
| Story dan ritme | Beat dipahami dalam urutan tayang pada kecepatan normal |
| Framing wide dan close | Subjek, proporsi terhadap set, aksi tangan atau wajah, serta margin crop |
| Kontinuitas | Posisi, arah layar, ekspresi, properti, dan kontak cocok melewati cut |
| Gerak lokal | Bentuk berubah saat napas atau gesture, dengan tumpuan tetap stabil |
| Compositing | Urutan tumpang tindih, warna mask, celah sprite, dan bayangan menyatu |
| Suara dan teks | Level relatif, akhir cue, lip sync, subtitel, serta momen hening |
| Keluaran akhir | Durasi, rasio, resolusi, FPS, stream audio bila diminta, dan player sasaran |

- Buat contact sheet yang mencakup pembuka, frame puncak aksi, sisi-sisi cut penting, dan penutup. Cek area yang sangat cepat, seperti kedut telinga atau pegangan, dengan stepping frame.
- Tonton klip juga pada kecepatan normal dan ukuran layar pengguna. Untuk adegan subtil, bandingkan dua fase pada kamera yang sama. Kontak stabil pada dua frame puncak memberi bukti yang lebih kuat daripada satu gambar diam.
- Saat gambar berubah dari preview ke ekspor, cek transform kamera, resolusi render, pengaturan warna, dan dampak penyandian. Buka file hasil jadi dan periksa beberapa timecode representatif.
- Pada scene atau aplikasi yang dirilis, buka rute yang benar-benar akan diakses pengguna dan tunggu scene tampil. Pastikan modul, media, serta palette termuat dan playback berjalan. Periksa tampilan ponsel jika tautannya akan dibuka di ponsel.

## Siapkan deliverable

- Tentukan hasil sesuai permintaan, seperti storyboard, animatic, scene yang masih dapat diedit, render video, atau rute demo. Sertakan file sumber bila pengguna perlu mengubah rig atau timing.
- Pilih ukuran, rasio, FPS, format, dan warna dari brief atau format proyek. Untuk pengiriman video, pastikan enkoder merender dari konstruksi timeline final dan menyertakan stream suara yang diminta.
- Simpan hasil QA di lokasi yang sesuai dengan proyek atau gunakan folder sementara untuk percobaan. Jalankan verifikasi proyek setelah perubahan kode atau data apabila aturan proyek mengharuskannya.
- Pada handoff, sebutkan tautan atau file, momen yang patut dilihat, dan keterbatasan verifikasi yang masih relevan. Gunakan cakupan distribusi yang disetujui.
