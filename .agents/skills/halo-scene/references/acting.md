# Menyusun akting, kamera, dan kontak

Gunakan [generator asli](../../../../blender/tools/halo_cats/bola_lorong.py), [lintasan](../../../../blender/tools/halo_cats/lorong_timing.py) dan [lembar pose](../../../../blender/scenes/bola-lorong/Pose.png) sebagai contoh. Semua frame di bawah berbasis 1. Waktu detik = (frame − 1) / 24.

## Ubah referensi menjadi keputusan gerak

Bila tersedia video, catat fps sumber dan beri waktu pada apa yang terlihat. Untuk tiap aktor tulis arah pandang, telapak penopang, pose tangan, benda yang disentuh, perubahan mata dan mulut. Bandingkan posisi rendah, posisi tinggi, dan satu pose antaranya. Tandai bagian yang tertutup. Jangan menyebut perkiraan sebagai pengukuran. Untuk memindahkan waktu ke 24 fps pakai `1 + round(detik * 24)`. Ambil prinsip geraknya dan ciptakan blocking untuk pemeran proyek.

Contoh keputusan penyutradaraan dalam Bola di Lorong. Angka ini milik adaptasi.

| Frame | Shot dan tujuan | Gerak utama dan reaksi |
| --- | --- | --- |
| 1–25 | Samping 48 mm, kenalkan bola | Bambang menumpu satu kaki, bola terangkat. Kedua anak bergantian berkedip dan mengalihkan tatapan. |
| 26–52 | Samping mengikuti start | Pelari lebar mulai 26, pelari tenang 28. Bambang menurunkan badan dan menggelindingkan bola pada 44. Jari membuka, lengan menyusul. |
| 53–109 | Depan 41 mm, bandingkan wajah dan langkah | Kamera mundur mengikuti X pelari lebar. Keduanya memejam, pelari tenang membuka mata di 75, rekannya di 82. Arah kepala menyusul lirikan. |
| 110–135 | Lebarkan jarak kamera, pertahankan arah | Tekuk di 115, buka jalur tengah, puncak di 126 dan 128. Tangan ikut menjaga keseimbangan. |
| 136–192 | Tiga perempat, lensa 45 ke 66 mm | Bola mendahului. Pelari berhenti di 152 dan 162. Kelopak pelari tenang turun sedikit ketika mereka saling pandang. |

Untuk cerita lain isi tabel pendek **frame / tujuan shot / aksi penopang / reaksi / benda / frame uji**. Contoh “Buku jatuh” dapat dimulai dari telapak memegang buku, jari membuka, mata turun sebelum kepala, lutut menekuk saat meraih, dan badan pulih sambil memeluk buku. Hitung ulang kontak berdasarkan ukuran buku. Hindari mewarisi waktu gelinding maupun gerak lari jika tidak relevan.

## Membuat generator baru

Simpan modul baru di `blender/tools/halo_cats/`. Pakai nama dan direktori hasil unik. Panggil helper ini dari proses Blender latar belakang yang baru. `setup()` membersihkan scene aktif. Mengimpor modul saja tidak menjalankan produksi asli. Jangan aktifkan `setup()` dari sesi berisi perubahan manual.

```python
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import bola_lorong as h

h.setup()
scene = h.scene
# Bangun geometri sesuai denah di sini. h.stage() khusus lorong.
actor = h.load("Popo")
root = actor.rig.parent
h.key(root, 1, location=(0, 0, 0))
actor.body_at(1, h=-.035)
actor.foot(1, ".L")
actor.foot(1, ".R")
actor.head(1, 0, 0, 0)
h.face(actor, 1, 0, 0, 0, .1, 0)
```

Potongan di atas hanya menyiapkan satu pose. Lanjutkan dengan properti, lintasan, bayangan, kamera dan penyimpanan terpisah. Untuk memakai seluruh aksi lorong sekaligus, panggil `scene, room = h.build("Pobi", "Pobo")` sebagai pengganti rangkaian di atas. Bila hanya ingin set beserta kamera, gunakan `h.build(background_only=True)`. Peta fungsi berikut membantu memilih bagian yang perlu diubah.

| Kebutuhan | Titik edit |
| --- | --- |
| Jalur, waktu mulai dan rem | `runner_path()` di lorong_timing.py. Gunakan fungsi X yang sama untuk kaki, induk rig dan kamera. |
| Gaya gerak dan wajah | `runner()` untuk kedua pelari, `throw()` untuk Bambang, `face()` dan `fingers()` untuk detail. |
| Pose lain | Cari nama fungsi di `physical_actions.py`, `locomotion_actions.py`, `cat_actions.py`. Ikuti tanda tangan lokal, salin bagian yang dibutuhkan saja. |
| Perpindahan antarkamera | `camera()` dan keyframe dinding di `stage()`. Perbarui juga marker, durasi, dan daftar frame uji. |

## Aturan gerak yang bisa dipakai ulang

- **Rig.** `load()` menyalin objek dari master dengan `link=False`, melepas Action lama dan mematikan NLA pada salinan sambil mempertahankan driver. Hindari `rig.animation_data_clear()` pada armature. Itu juga menghapus driver IK. Nama tulang memakai akhiran `.L` dan `.R` milik karakter.
- **Ruang koordinat.** Gerak sepanjang ruangan ada pada induk rig. `body_at`, `foot`, dan `paw` bekerja dalam ruang armature. Skala Bambang 1,18, kedua pelari 0,70. `rotation_euler` objek memakai radian. Helper `p.rot`, `p.head`, `p.arm` menerima derajat.
- **Kaki.** Satu siklus 12 frame, kaki lain bergeser 6 frame. Gunakan `u = (t-start+offset) % 12`. Pada fase tumpu `u <= stance` pakai stance 2 untuk pelari lebar, 3 untuk pelari tenang. Hitung offset sepanjang langkah dari selisih X tubuh dengan X saat tengah tumpuan, dibagi skala. Pada ayunan, pindah ke jangkar berikut dengan smoothstep, angkat memakai `sin(pi*v)**1.45` untuk fase v dalam 0–1. Periksa posisi telapak dunia ketika berbelok. Untuk yaw berubah besar gunakan `LocoShot.world_foot()`.
- **Kontras.** Tinggi angkat dasar 0,225 dan 0,263. Pelari lebar memutar badan hingga 12°, ayunan bahu sekitar 54°. Pelari tenang memutar 4°, ayunan 13° dengan siku terlipat. Variasikan fase, postur dan energi secara terpisah. Telinga mengikuti naik turun badan, empat ruas ekor merespons berurutan.
- **Wajah.** `face(p,t,look,up,blink,jaw,brow,top)` mengatur tatapan, kelopak senyum, rahang, alis dan kelopak atas. Mulai dengan look ±65, up ±40, blink 0–1 dan jaw 0–0,7. Cek arah secara visual untuk tiap yaw. Tahan ekspresi selama beberapa langkah. Saat dua tokoh menanggapi hal yang sama, beri jeda sesuai kepribadian.
- **Properti.** `p.paw(t,side,mix,wrist,direction,close)` menggunakan posisi pergelangan lokal. Saat kontak, bawa mix ke 1 dan ikat kedua tangan ke pusat benda dengan offset berlawanan. Jari melengkung saat menahan lalu merenggang saat lepas. Untuk target dunia gunakan `rig.matrix_world.inverted() @ posisi_dunia` pada transform yang sudah dievaluasi. Setelah lepas, mulai dari posisi dunia terakhir. Bola berjari-jari 0,349 × 2,1 ≈ 0,733. Pusatnya turun sampai Z sekitar 0,734. Putaran dalam radian mengikuti jarak dibagi radius.
- **Kamera.** Dalam shot depan kamera di X lebih kecil, melihat ke +X. Y negatif muncul di kanan layar. Cek telinga paling tinggi dan kaki terbawah sepanjang gerak. Bila kaki terpotong, tambah jarak kamera sebelum mengubah ukuran aktor. Jika dua pelari saling menutupi di profil, pisahkan X awal dan dekatkan lagi setelah cut.

## Penyerahan

Jika diminta tanpa render, berikan resep atau kode, hasil pemeriksaan statis dan daftar pose yang masih harus dilihat. Jangan mendaftarkan video yang belum ada.

Jika hasil sudah dirender, tinjau sebelum dan sesudah kontak 43/44/45 serta cut 52/53 dan 135/136. Periksa jari, bayangan, mata dan arah gerak pada ukuran tayang. Untuk varian baru, salin hanya hasil final ke `blender/scenes/<id>/`, simpan resep dan generator yang diperlukan untuk membuatnya ulang. Beri nama berbeda agar file suntingan manual aman. Bila menambahkan ke galeri, ikuti struktur entri `bola-lorong` di `rig-gambar/engine/showcase_catalog.js`, termasuk URL MP4 dan sheet. Perbarui versi impor setelah perubahan katalog bila cache masih menampilkan data lama.

Jalankan `npm run preview:studio` dari `rig-gambar` jika belum aktif. Periksa `http://127.0.0.1:4175/showcase-karakter.html?scene=<id>` menggunakan id sebenarnya. Cek pemutar di tab Scene & Video dan lembar pose. Panggung live terpisah dari video ini. Jalankan pemeriksaan proyek di AGENTS.md dan `node --test test/showcase.test.mjs` di rig-gambar sesuai ruang lingkup dan batas sumber daya pengguna.
