# Latar pastel dengan kedalaman nyata

Contoh produksi ada di [stage()](../../../../blender/tools/halo_cats/bola_lorong.py) dan [physical_props.py](../../../../blender/tools/halo_cats/physical_props.py). Kesan gambar 2D berasal dari bidang warna datar dan tepi bertingkat. Saat kamera bergerak, pintu yang dekat melintas lebih cepat karena letak geometrinya di ruang 3D. Tidak perlu menggeser gambar pintu tiap frame.

## Dari brief ke bentuk

1. Buka [acuan interior](../../../../shared/backgrounds/living_room.jpg) atau [acuan luar](../../../../shared/backgrounds/shot07_garden_lunch.png) sesuai lokasi. Catat tiga warna bidang luas, satu warna bingkai, arah garis lantai dan satu benda penentu skala.
2. Tuliskan rute aktor dan kamera sebelum menempatkan furnitur. Di lorong, X memanjang, Y melintang, Z naik. Anak berlari menuju X negatif. Bagian tengah dipakai bola. Jaga area sekitar Y ±1,5 bebas dari properti yang menghalangi lompatan. Sisakan ruang ekstra untuk ekor dan tangan.
3. Susun lantai, dinding jauh, panel, pintu, lalu aksen. Lihat siluet pada ukuran kecil. Jika telinga menyatu dengan bingkai, pindahkan dekorasi atau gelapkan sedikit bidang belakang. Hindari detail kontras di belakang mata.
4. Untuk ruangan baru ubah arsitekturnya. Misalnya, ruang baca mendapat rak rendah dan jendela lebar, bukan deret pintu berulang. Pertahankan satu objek besar penentu skala. Letakkan benda kecil dalam kelompok dan sisakan area tenang sepanjang lintasan.

## Resep warna

Salin [senja.json](../assets/senja.json) dan ubah hanya warna yang diperlukan. Nilai adalah sRGB heksadesimal enam digit tanpa tanda pagar. `palette: {}` memakai semua warna pagi. Gunakan key yang persis sama seperti contoh JSON.

| Kunci | Pagi | Fungsi |
| --- | --- | --- |
| wall, end | FFF0BC, FCEBBD | Dinding samping terang dan ujung sedikit lebih gelap |
| panel, groove | ABD6C9, 97C4B9 | Bidang bawah dan garis antar papan |
| trim | FFF9E7 | Lis pembatas agar kaki dan dinding terbaca |
| door, inset, raised | E69878, CD785F, F9AF88 | Dasar, garis panel gelap, permukaan terang |
| floor | FFD49D, FFCE90, FFD09A | Tiga warna berdekatan, bergantian tanpa pola mencolok |

Penggantian dilakukan saat membuat panel saja. Warna rig, bola, kenop dan lukisan tetap. Untuk menjaga benda biru terlihat, misalnya, pilih warna hangat pada dinding dan cek apakah benda terpisah dari panel. Untuk penggantian lain, ubah generator set baru. Hindari mengubah material global dengan nama warna yang juga dipakai properti lain.

## Ukuran dan urutan membangun set

Angka ini mengikuti satuan dunia adegan asli. Sesuaikan dengan tinggi mata dan rute kamera baru.

| Bagian | Geometri |
| --- | --- |
| Lantai | 14 papan ukuran (32, 0.553, 0.06), pusat Z = −0.03 agar permukaan tepat Z = 0. Pusat Y = (i − 6.5) × 0.56. Alas lebih gelap mengisi celah. |
| Dinding | Dua parent kosong di Y ±3.6. `scale.y` mengikuti tanda sisi sehingga Y lokal negatif selalu menuju tengah. Plafon Z 5.5. Ujung X 6. |
| Panel | Tinggi 1.38, pusat Z 0.69. Lis di Z 0.105, 1.41 dan 5.21. Nat tiap 0.435. |
| Pintu | Pusat X = 5.2 × i + 2.45 untuk i dari −4 sampai 0. Kusen 2.21 × 3.98, daun 1.83 × 3.76. Kenop di Z 1.87. |
| Bingkai | Geser X −2.55 dari pusat pintu. Tumpuk empat bidang dari 1.69 × 1.25 ke 1.20 × 0.82. Majukan 0.025 tiap lapis. Tambahkan matahari dan dua bukit. |

`box(parent, nama, pusat, ukuran, hex, edge)` memakai **ukuran penuh**. `oval(parent, nama, pusat, ukuran, hex)` memakai **radius**. Semua posisi lokal terhadap parent. Pakai `edge=0` pada bidang datar dan 0.02–0.07 pada sudut yang perlu dilunakkan. Bidang dekorasi harus memiliki permukaan depan yang berbeda agar tidak berkedip.

Contoh pengganti lukisan di generator baru, di dalam loop dinding setelah `x -= 2.55`. Gunakan `from physical_props import box`. Letakkan tinggi rak cukup jauh dari kepala pemain.

```python
box(wall, "Rak", (x, -.22, 2.60), (1.70, .36, .10), "BC785B", .025)
box(wall, "Lis rak", (x, -.41, 2.62), (1.68, .03, .05), "F8C590", .01)
for j, (h, warna) in enumerate([(.48,"8EBFB3"), (.38,"F3AD8B"), (.53,"94B9D3")]):
    box(wall, "Buku", (x-.48+j*.20, -.24, 2.65+h/2), (.18,.23,h), warna, .012)
```

Puncak rak di 2.60 + 0.10/2 = 2.65. Semua buku mulai di sana. Gunakan perhitungan yang sama untuk kursi, meja, dan benda yang bertumpu.

## Warna, bayangan dan kamera

- `material()` memakai `rgba()` untuk konversi sRGB ke linear lalu menyambungkan Emission langsung ke Material Output. Gunakan Standard dan Cycles seperti `setup()`. Kontras berasal dari lapisan warna. Tambahkan bayangan kontak secara terpisah, misalnya oval D59469 tipis di atas papan. Kecilkan ketika kaki terangkat.
- Bola contoh memakai tiga lapisan hijau dengan pusat sedikit bergeser, dua pita dan kilau. Putar pita mengikuti jarak, pertahankan arah kilau. Bentuk volumenya tetap terbaca tanpa cahaya realistis.
- Dalam shot samping kamera berada di luar ruangan. Geser parent dinding dekat beserta semua anaknya ke Y −16 di frame 1–52 dan 136–192. Kembalikan ke −3.6 di 53–135. Kunci kedua frame berurutan di setiap cut agar dinding tidak bergerak melewati aktor. Sesuaikan titik cut bila shot berubah.
- Saat render diizinkan, periksa tiga sudut tanpa aktor, lalu wide dan detail dengan aktor. Bila hanya menyiapkan rencana, tulis frame pemeriksaan dan gunakan referensi yang tersedia. Jangan menyatakan warna varian sudah lolos QA tanpa melihat hasilnya.
