# Estafet produksi animasi · satu sesi aktif

**Perintah untuk sesi baru** — “Lanjutkan.” Bila aplikasi tidak memuat petunjuk proyek otomatis, gunakan “Baca AGENTS.md di root dan lanjutkan dari checkpoint aktif.”

Satu agen dapat menempuh beberapa tiket berurutan. Pergantian agen boleh terjadi di tengah tiket, saat kuota habis atau saat pengguna mengalihkan pekerjaan. Huruf A menandai pekerjaan aset, C pekerjaan alat dan film, G penilaian hasil. Semua agen boleh mengerjakan semua jenis tiket. Hanya [AGENTS.md](../../AGENTS.md) menyimpan posisi terkini. Dokumen ini panduan tetap.

## Mengambil alih tanpa riwayat chat

1. Baca blok di antara `ANIMATION-CHECKPOINT:START` dan `ANIMATION-CHECKPOINT:END` di root. Baca [spesifikasi](README.md), [kontrak](CONTRACT.md) dan bagian yang sesuai di [roster](roster.json). Gunakan folder kerja yang berisi perubahan lokal, termasuk file baru. Pindah aplikasi di folder yang sama tidak memerlukan commit atau branch baru.
2. Cocokkan `git branch --show-current`, `git rev-parse --short HEAD`, `git status --short --untracked-files=all` dan diff terkait dengan catatan. Periksa file di disk, termasuk yang belum dilacak Git. Jangan menjalankan reset, clean, stash, restore atau membuat worktree kosong untuk menyamakan keadaan. Bila berbeda, selidiki bagian yang berubah dan pertahankan pekerjaan pengguna.
3. `READY` berarti ambil langkah berikutnya. `IN_PROGRESS` setelah kuota habis berarti periksa pekerjaan parsial. Lihat apakah proses render, build atau ekspor masih berjalan sebelum memulainya lagi. Bila pekerjaan sudah lengkap, validasi hasilnya lalu maju. Bila hanya sebagian, lanjutkan dari berkas atau frame terakhir yang valid. Jika ada penulis aktif lain pada berkas yang sama, hindari penulisan bersamaan.
4. `BLOCKED` berarti periksa ulang kendala, coba pemulihan yang aman dan tetap kerjakan bagian independen yang diizinkan. `DONE` berarti laporkan hasil terakhir jika tidak ada tugas terbuka. Jika blok hilang atau terpotong, cocokkan artefak, hash dan laporan dengan urutan di bawah. Pulihkan dari bukti terakhir yang lengkap. Jangan menebak persetujuan kreatif.
5. Sebelum mengedit, tulis status `IN_PROGRESS`, tiket, sublangkah, target hasil dan jalur file agar sesi berikut bisa pulih jika aplikasi terputus. Baca revisi terbaru sebelum menyimpan agar tidak menimpa catatan baru. Setelah setiap sublangkah, simpan apa yang benar-benar terjadi, hasil uji, bagian belum diuji, serta tindakan selanjutnya. Lanjutkan pekerjaan dalam ruang lingkup pengguna tanpa menunggu pergantian agen.
6. Menjelang berhenti, tulis `READY` bila pekerjaan bisa diteruskan atau `BLOCKED` beserta alasan dan syarat pemulihan. Sertakan status proses, folder output, frame terakhir, versi, kesalahan yang dapat diulang dan tes yang tersisa. Jangan mengandalkan kesempatan menulis pesan terakhir saat kuota habis. Jangan commit, push atau deploy hanya untuk berpindah agen.

Contoh jika terputus di C1.1 — apabila laporan Naoki dan Ido ada, validasi keduanya terhadap hash sumber. Jika keduanya sesuai dan laporan Popo belum ada, teruskan Popo dan uji keluaran gabungan. Jangan membuat ulang dua laporan yang sudah sah tanpa alasan.

## Urutan pekerjaan dan bukti selesai

Gunakan ID tiket dan ID karakter atau shot dalam checkpoint. Pecah pekerjaan panjang menjadi satu karakter, satu klip, satu pemeriksaan atau satu rentang frame per pembaruan. Bila ada revisi baru, periksa ulang hanya hasil yang bergantung pada input berubah.

| Urutan | Tindakan | Bukti untuk maju |
|---|---|---|
| S0 | Tetapkan file model, calon master, pustaka dan versi alat. Pisahkan hasil tes lama dari regresi. | Hash 12 model, 12 calon master dan 3 pustaka sesuai roster. Periksa 21 file arsip dengan [manifest](../../not_used/meshy-cats/manifest.json). Catat setiap perbedaan sebelum mengubah acuan. |
| C1.1 | Buat `project/showcase/tools/production/audit-glb.mjs`. Baca GLB dengan Node dari root tanpa mengubahnya. Mulai Naoki, Ido, Popo. | `production/reviews/<id>/baseline/audit.json` per karakter memuat ID, hash, ukuran, scene, node dan parent, skin dan joint per indeks, mesh aktif, morph per mesh, klip, track dan duplikat. Bandingkan angka dengan roster, laporkan target ambigu. Uji nama duplikat dan GLB rusak. |
| C1.2 | Validasi [profil](profile.template.json) dan pustaka. Bedakan draf dan kandidat rilis. | Uji hash salah, jalur di luar repo, kontrol wajib hilang, nama ganda dan profil valid. Laporkan perbedaan pemuat Showcase dan film. |
| A1 | Audit Blender satu per satu untuk Naoki, Ido, Popo. | Profil draf per karakter, perbandingan depan, tiga perempat dan profil, hierarchy, batas gerak dan atribusi masalah ke master, ekspor atau pemutar. |
| C2 | Buat pembaca profil serta adapter Jahil multi-skin dan Halo memakai aset acuan. | Dua instans mandiri, scrub, reset, pergantian mesh dan ekspresi tanpa tangan atau wajah hilang. Jalur lama tetap tersedia. |
| A2 | Siapkan kandidat Naoki Jahil r001 dengan ekspor portabel dari sumber teridentifikasi. | Bukti 14 klip internal, gerak ekstrem, dua tarian, close-up dan impor ulang. Tulis READY terakhir. |
| A3 | Siapkan kandidat Ido lalu Popo. Simpan checkpoint setelah setiap ID. | Bukti telinga, mata, ekor, telapak, duduk, tumpuan dan akting masing-masing. |
| C3 | Susun indeks klip dari library dan FBX, retarget, gerak badan, mask wajah, tatapan, kontak, dialog dan seek. | Klip terkurasi, sumber tercatat dan uji ekspresi ganti tanpa mengganggu posisi kaki. |
| G1 | Muat ulang paket tiap karakter tanpa mengedit isinya. | Laporan `accepted_asset` atau `changes_requested` per ID. Jika gagal, perbaiki penyebab, kirim revisi dan ulang G1 untuk ID itu. |
| C4 | Buat beat sheet dan `project/movie-generator/scenes/three/naoki-crown-pilot.json` terpisah dari episode lama sesuai pilot 18 detik. | Blocking tanpa suara, versi berakting, lembar frame, playback, audio, metrik dan bukti kontak mahkota. |
| G2 / A4 | Uji apakah keputusan Naoki dan perubahan Ido terbaca tanpa dialog. Periksa ulang bersama audio. | Catat penilaian kreatif, versi dan frame. Bila gagal, revisi lapisan bermasalah dan ulang uji. Tahan perluasan sampai pilot lolos. |
| A5 → C5 → G1 | Kerjakan tiap karakter gelombang A, B, C menurut roster. Urutkan aset, integrasi, tes pribadi lalu tes pasangan. | 12 profil diterima beserta bukti dan batas kemampuan. |
| C6 | Migrasikan 30 shot sesuai urutan prioritas spesifikasi. | Catatan emosi, tumpuan, audio dan QA per shot, pemeriksaan transisi dan playback episode berurutan. |
| G3 | Periksa hasil rilis, sumber, versi dan pemulihan. | Semua pemeriksaan wajib dan visual lulus, review kreatif tercatat dan versi lama dapat dipulihkan. Publikasi mengikuti instruksi eksplisit pengguna. |

## Penyimpanan hasil tiap tahap

- Gunakan `blender/tools/production/` untuk alat Blender dan `blender/test/` untuk uji. Gunakan `project/showcase/` dan `project/movie-generator/` sesuai fungsi. Lindungi seluruh sumber, katalog aktif, film lama dan `not_used/` selama eksperimen.
- Pisahkan kandidat dari penilaian meskipun agen yang sama membuat keduanya. Simpan draf sebelum ekspor. Tutup semua berkas dan tulis `READY.json` paling akhir. Status `READY` di AGENTS hanya menandai pergantian sesi. Paket tanpa `READY.json` tetap draf.
- Setelah kandidat selesai, jangan menimpanya. Buat nomor revisi berikutnya untuk perubahan aset. Saat promosi, pertahankan satu master aktif tiap ID, gunakan hanya hash yang disetujui, dan simpan acuan pemulihan yang kompatibel.

```text
production/candidates/ido/r001/
  Ido.blend
  ido_showcase.glb
  profile.json
  clips.json
  presets.json
  evidence/
  READY.json
production/reviews/ido/r001/
  report.json
  frames/
  review.md
production/registry/
  candidate.json
  released.json
```

`READY.json` memuat `id,revision,contractVersion,baseSnapshot,profileSha256,files`. `files` memetakan setiap jalur relatif paket ke SHA-256 kecuali READY sendiri. Cocokkan manifest, profil dan hash sebelum memuat. Semua bukti mengacu pada revisi tersebut. Kiriman ulang menjadi `r002`. Jangan mencampur .blend revisi baru dengan GLB revisi lama.

Contoh laporan integrasi, nilai di bawah hanya ilustrasi format.

```json
{
  "ticket":"G1",
  "id":"ido",
  "revision":"r001",
  "decision":"changes_requested",
  "issues":[{
    "severity":"blocking",
    "owner":"pemutar",
    "scene":"P5",
    "frames":[395,396,397],
    "expected":"Mahkota tetap pada posisi dunia saat berpindah induk",
    "observed":"Terjadi perubahan posisi saat pengikatan",
    "evidence":"frames/P5-contact.png"
  }]
}
```

- **Diagnosis** — bila kelainan juga muncul saat impor ulang bersih, periksa master dan ekspor. Bila hanya muncul di episode, periksa pemuat, pengikatan, urutan gerak dan waktu shot. Bandingkan waktu dan kamera identik sebelum mengubah geometri.
- **Kelayakan** — pemuat gagal, karakter salah, tangan hilang, properti terlepas, ekspresi terbalik atau keputusan cerita tidak terbaca memblokir penerimaan. Catat kekurangan kosmetik, dampak dan sasaran perbaikan.
- **Pemulihan** — uji versi kandidat melalui konfigurasi terpisah. Bila muncul regresi, pilih kembali registry, profil, aset, adapter dan shot versi kompatibel. Periksa ulang setelah cache dibersihkan.

## Pemeriksaan sebelum integrasi

Dari `blender/` jalankan `python -B -m unittest discover -s test -p "test_*.py"` dengan NumPy, Node dan ffprobe tersedia. Dari `project/showcase/` jalankan `npm run test:all`, `npm run lint` dan `npm run build`. Pastikan build berisi GLB pilihan dan 11 Halo tanpa kucing Meshy. Jalankan pratinjau via `npm run preview:studio`. Periksa playback, seek, frame kritis, audio dan film ekspor dengan ketentuan [kontrak](CONTRACT.md). Simpan hasil sebelum dan sesudah secara terpisah. Jika pemeriksaan wajib gagal, tulis penyebab dan tandai rilis tertahan.
