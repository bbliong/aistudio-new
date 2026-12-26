---
name: halo-scene
description: Rancang dan buat scene baru Puppet Studio dari brief atau referensi. Gunakan untuk menyutradarai karakter Halo, menentukan tone warna pastel ala Bola di Lorong, membangun background interior atau eksterior, mengatur kamera, akting, kontak benda dan timing Blender 3D bergaya 2D. Berlaku untuk berbagai lokasi, aksi, durasi dan jumlah pemeran.
---

# Halo Scene

Untuk film 3D Rumah Halo, dahulukan [standar film dan acuan Gendong Bayi r244](../../../docs/animation-production/MOVIE_DIRECTING_STANDARD.md). Gunakan pembuka Rumah Halo 0–5 detik, profil pemeran, pemutar, pencahayaan, kamera, tatapan dan kelopak seri tersebut.

Mulai dari **perubahan yang perlu terlihat oleh penonton**. Ambil gaya visual dari [contoh yang disetujui](../../../blender/scenes/bola-lorong/Pose.png). Tentukan lokasi, aksi, durasi, pemain dan kamera dari brief baru. Bila pengguna hanya mengatakan “tone seperti sebelumnya”, pertahankan hubungan warna dan kualitas gerak. Jangan otomatis menambahkan dua pelari, bola, lorong atau tiga cut.

Baca aturan proyek `AGENTS.md`. Ikuti batas terakhir pengguna. **Saat diminta tanpa render atau RAM/GPU terbatas**, kerjakan storyboard, data, generator dan tes ringan sesuai permintaan. Jangan buka Blender, server, pemutar, FFmpeg atau membuat frame. Sebutkan bagian visual yang belum diuji.

## Alur ringkas untuk konteks kecil

Gunakan langkah berikut sebagai catatan produksi pendek. Jika pengguna meminta implementasi, teruskan sampai berkas kerja yang diminta selesai. Hindari menghabiskan konteks untuk menjelaskan teori.

1. **Cerita.** Tulis satu baris “Siapa ingin apa → apa yang berubah → bagaimana ia bereaksi → bukti visual di akhir”. Untuk adegan tenang, perubahan bisa sekecil tatapan yang beralih atau bahu yang turun. Bedakan permintaan wajib dari pilihan kreatif.
2. **Pose penentu.** Pilih gambar yang langsung menjelaskan peristiwa meski video dibisukan. Tetapkan arah tatapan, kaki atau bagian tubuh penahan berat, letak tangan dan benda. Kerjakan pose ini dahulu. Rancang gerak sebelum dan sesudahnya dari hubungan fisik tersebut.
3. **Ruang dan kamera.** Gambar denah singkat dalam teks. Catat kiri/kanan layar, dekat/jauh, tinggi tumpuan, jalur masuk dan keluar. Mulai dengan satu kamera yang memperlihatkan penyebab dan akibat. Gunakan wide untuk geografi, medium untuk tangan dan lawan main, close untuk informasi kecil. Pindah kamera hanya bila penonton perlu melihat informasi lain. Sisakan ruang ke arah gerak. Cek pose terlebar, tertinggi dan terendah.
4. **Warna.** Buka acuan lokasi di `shared/backgrounds/`, misalnya [interior](../../../shared/backgrounds/living_room.jpg) atau [luar](../../../shared/backgrounds/shot07_garden_lunch.png). Gunakan resep tone di bawah. Tentukan bidang yang tepat di belakang wajah dan benda penting sebelum menambah dekorasi.
5. **Bangun set.** Letakkan bidang penopang, penanda ukuran seperti meja, bidang jauh, objek interaksi, lalu aksen. Turunkan tinggi benda dari jangkauan rig pada pose penentu. Hitung puncak kotak sebagai pusat Z + setengah tinggi. Pastikan anggota tubuh dapat menyentuhnya tanpa diregangkan. Gunakan geometri berlapis, tepi lunak, Emission dan Standard untuk set Blender. Pakai rig asli untuk karakter.
6. **Timing.** Bagi beat berdasarkan perubahan aksi. Tuliskan satu baris per beat dengan frame, tumpuan, gerak utama, reaksi, tatapan dan kamera. Mulai dari kontak, beri persiapan sebelumnya dan waktu pulih sesudahnya. Arahkan mata sebelum kepala bila karakter menyadari sesuatu. Biarkan telinga atau ekor menyusul perubahan badan. Bedakan energi dua pemain melalui amplitudo, titik berat dan jeda respons. Satu pemain boleh diam.
7. **Periksa.** Pastikan akhir beat menyambung ke awal berikutnya. Di kontak f−1, f, f+1 cek siapa memegang benda, posisi dunia, tumpuan dan bayangan. Untuk setiap cut cek kedua sisinya. Tambahkan puncak emosi dan gerak ekstrem. Bila visual boleh diuji, cek siluet kecil, detail tangan, lalu putar pada kecepatan normal. Perbaiki masalah terbesar dahulu.

## Tone pastel ala Halo

Gunakan warna **berdasarkan peran dalam gambar**. Contoh pagi cerah di bawah bisa dipindahkan ke dapur, kebun, toko atau kamar. Jika pengguna menentukan waktu atau suasana lain, pertahankan urutan fokus sambil mengganti hue.

| Peran | Warna awal | Cara memilih |
| --- | --- | --- |
| Bidang jauh | FFF0BC | Luas, terang, detail rendah. Sisakan area tenang di belakang mata. |
| Penopang | FFD49D | Lantai, pasir atau alas. Hangat dan cukup berbeda dari kaki. |
| Bidang tengah | ABD6C9 | Mint lembut untuk menyeimbangkan krem, misalnya lemari, daun atau kursi. |
| Bentuk sekunder | E69878 | Koral pada beberapa massa besar. Tepi gelap CD785F, sisi terang F9AF88. |
| Detail dan kontak | FFF9E7 / D59469 | Lis terang tipis dan bayangan pendek di titik tumpu. Sesuaikan bayangan dengan warna alas. |
| Fokus | 337E80 | Kontras lokal terkuat di wajah atau benda pemicu. Bila ekspresi adalah fokus, tenangkan benda sekitarnya. |

Jika bulu krem menghilang di depan dinding krem, tempatkan bidang mint di belakang siluet. Jika bulu gelap menyatu dengan rak, terangkan rak. Jika dekorasi mencuri perhatian, dekatkan terang dan saturasinya ke bidang induk. Pertahankan warna identitas karakter. Pada malam hari, pisahkan bidang dingin yang redup dari sumber cahaya hangat kecil. Jangan menurunkan kecerahan seluruh frame secara merata.

## Cara kerja praktis

Dari akar repo, alat opsional ini mencetak palet dan rentang frame tanpa membuat file. Pilih `hangat`, `sejuk` atau `redup`, beri durasi setiap beat dalam detik, lalu nomor frame kontak jika ada. Default 24 fps, ganti lewat `--fps`. Satu beat tidak harus menjadi satu shot.

```powershell
python -B .agents/skills/halo-scene/scripts/plan.py hangat 1.5 0.5 1.25 0.75 --contact 48 71
```

Baca hanya bagian yang diperlukan.

- [Contoh pengambilan keputusan](references/directing.md) untuk menerjemahkan brief baru ke denah, tone, pose dan timing. Ada contoh dapur, taman, dan kamar malam.
- [Latar dan geometri](references/background.md) untuk detail set Blender. [Rig dan kontak](references/acting.md) untuk API serta contoh kalibrasi. Buat generator baru di `blender/tools/halo_cats/` dan hasil terpisah di `blender/scenes/<id>/`. Gunakan `setup()` dan `load()` pada proses Blender terpisah jika diizinkan. Tulis fungsi set, aksi, dan kamera sesuai brief.
- [Movie Creation](../movie-creation/SKILL.md) untuk dialog, suara atau scene JSON Canvas. Gunakan alur proyek yang diminta. Pelihara tone dan beat di kedua jalur.
- [Resep khusus lorong](references/lorong.md) hanya untuk permintaan mengulang aksi Bola di Lorong. `make.py` khusus contoh tersebut.
