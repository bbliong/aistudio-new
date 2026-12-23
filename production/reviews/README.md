# Pemeriksaan pilot · Naoki, Ido, Popo

Status awal A1. Gambar abu-abu memperlihatkan geometri saat kerangka di pose istirahat, tanpa tekstur, outline dan shader mata. Urutan kamera dari kiri adalah depan, 45°, samping. Setiap baris dinormalisasi ke bingkai secara independen. Tinggi di bawah berasal dari geometri yang tampil, dalam satuan adegan masing-masing. Jangan memakai angka ini langsung sebagai skala antaraktor.

| ID | Master Blender | Hasil impor GLB | Temuan dan tindakan |
|---|---|---|---|
| Naoki | [47 tulang, tinggi 2,000](naoki/baseline/master.png) | [7 × 34, tinggi 1,900](naoki/baseline/glb.png) | Rambut, telinga, lengan, jaket dan posisi tangan berbeda. `Naoki.blend` bukan sumber yang setara untuk Jahil. GLB menempatkan tubuh senyum dan overlay wajah pada skin 5, lima transisi di skin 0–4 dan jahil di 6. Pada pose senyum, enam rig lain sangat kecil. Gerakkan semua salinan joint yang terverifikasi dan ikuti perubahan skala dari klip. Jangan memaksa semua salinan terlihat. |
| Ido | [54, tinggi 2,058](ido/baseline/master.png) | [54, tinggi 2,910](ido/baseline/glb.png) | Bentuk tubuh dan ekor konsisten. Alis, garis pipi dan jari kaki tampil berbeda pada pembanding. Wajah dan jari ikut rantai induk, 19 node mesh tanpa skin langsung. Pertahankan anak tulang saat memuat. |
| Popo | [54, tinggi 2,182](popo/baseline/master.png) | [54, tinggi 3,088](popo/baseline/glb.png) | Periksa detail pipi, jambul dada dan ekor tebal. Kedua Ear dan EarTip ada. Masalah nama telinga pada pemutar perlu diuji lewat indeks node dan nama asli. |

Master Ido dan Popo sudah berskala sekitar 0,707 relatif terhadap GLB. Hindari mengalikan faktor dua kali. Pertahankan bukti dari file sumber sebelum menyimpulkan retopologi perlu. Gambar hanya memeriksa bentuk dasar. Kontak, gerak ekstrem, lip sync serta batas putaran bahu belum disetujui.

## Gerak dan pemuat

[Laporan pustaka](shared/baseline/libraries.json) memisahkan variasi transform dari bobot morph. 154 klip gerak Halo dan 688 klip Naoki memiliki transform berubah. Dari 81 klip wajah Halo, 80 memiliki transform berubah dan satu memiliki bobot berubah. Transform dapat menggerakkan alis atau telinga. Periksa mask setiap klip sebelum menumpuknya dengan gerak badan.

Pada acuan ini pemutar film memilih `naoki_final.glb` dan menyembunyikan mesh di luar pola nama lama. Pergantian URL saja berisiko menyembunyikan Jahil. Pertahankan film lama selama validasi adapter independen. Tiga profil di `production/candidates/<id>/r001/` masih draf. Rentang telinga ±0,35 rad adalah batas uji konservatif, belum menjadi batas anatomi final.

## Pengulangan dari root

- `node project/showcase/tools/production/audit-glb.mjs naoki ido popo` membandingkan sidik jari dan struktur dengan roster. Laporan `audit.json` memakai indeks asli glTF. `activeMeshNodes` berarti termasuk dalam scene, bukan jaminan tampak di kamera. Periksa juga skala induk dan klip.
- `node project/showcase/tools/production/audit-libraries.mjs` memeriksa pustaka, kesesuaian nama dan perbedaan pemuat.
- `blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/production/compare_sources.py -- naoki ido popo` membuat `master.png`, `glb.png` dan `blender.json`. Master hanya dibaca. Objek bantu dikeluarkan dari render. Untuk Jahil hanya rig senyum yang menjadi acuan visual.
- `node project/showcase/tools/production/draft-profile.mjs naoki ido popo` hanya untuk membuat profil awal yang belum ada. Pembaruan selanjutnya menjaga suntingan animator.
- `node project/showcase/tools/production/validate-profile.mjs production/candidates/ido/r001/profile.json` menampilkan kekurangan draf. Tambahkan `--release` untuk menolak draf. Penilaian artistik tetap terpisah.
