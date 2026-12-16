# Naoki di showcase

Dua jalur generator di direktori ini:

1. **`flatten_v2.py` (pratinjau R4)** mempertahankan rig Naoki v2, menambahkan
   morph dagu dan mata, lalu membuat tekstur cel sesuai turnaround pengguna.
2. `build.py` + `model.py` + `retarget.py` + `asset.py` (arsip): generator model
   showcase hasil rombak yang ditolak user (wajah kotak, rambut gumpalan).
   Ditetapkan 16 Des 2026 — jangan dipakai sebagai acuan bentuk baru.

## Jalankan flatten_v2.py

Dari akar repositori, gunakan Python 3 dengan NumPy dan Node.js untuk dekode Draco.

```sh
python3 blender/tools/naoki_showcase/flatten_v2.py
node --test rig-gambar/test/showcase.test.mjs
cd blender && python3 -B -m unittest discover -s test -p "test_naoki_flat.py"
```

Generator menulis `naoki_2d_flat.glb` dan `naoki_2d_flat_meta.json` di
`shared/characters/naoki/`. Tinta cokelat tua memakai slider 1.5 px, mode
12 fps mati dan klip awal Dance. V2 tidak mempunyai morph jari.

## Bentuk dan warna R4

- Buffer Draco, sendi dan inverse bind v2 dipertahankan. Morph bawaan
  `Dagu bulat` dan `Mata oval` berbobot 1. Proyeksi blush dan air mata
  menggunakan permukaan hasil morph. Tepi mata dan kelopak mengikuti oval.
- `naoki_cel.py` memetakan posisi permukaan pose bind ke atlas UV kepala,
  tangan dan tiga bagian jaket. Batas bayangan tunggal serta jahitan ikut
  bergerak bersama rig. Kaki dan popok memakai koordinat tambahan untuk
  memilih satu dari dua warna. Bagian terang kulit memakai `#FCE4D6`,
  bayangannya `#F4BCA2`.
- 20 morph mulut (`Jaw Open`, `Mouth A/I/U/E/O`, `Mouth MBP/FV/SZ/L/TD`,
  `Smile/Grin/Laugh/Frown/Quiver/Snarl/Smirk.L/Smirk.R`, `Jaw Mid`) disintesis
  sebagai kombinasi affine per-vertex dari delta `Tertawa` (buka-tawa) dan
  `Tatapan tajam` (smirk) yang sudah ada di mesh `Mulut • senyum dan tawa`.
- 76 klip dari `naoki_showcase.glb` (retarget 71 aksi katalog + 5 ekstrem dari
  `shared/animations/halo_clips_all.glb`) dikonversi: rotasi lokal model lama
  dirantai ke rotasi dunia (bind model lama identitas), lalu diubah ke lokal
  v2 dengan `L = parent⁻¹ · W_dunia · bind_v2`. Root/Hips dipetakan afin
  ke panggung v2 lewat kuadrat terkecil pasangan Dance (skala per-sumbu,
  offset Y; rms ≤ 0.008).
- Kanal `weights` aksi `Mulut • senyum dan tawaAction` dilekatkan ke animasi
  `AN_Naoki_Expressive_192f` sehingga tombol Dance tetap menampilkan tawa bake.

## Review visual (gerbang koordinator)

```sh
cd rig-gambar && node tools/naoki_flat_sheet.mjs
```

Alat lokal memuat GLB dan metadata R3 dari commit `8227906` lewat Git.
Chrome merender R3 dan R4 dengan kamera dan fase ekspresi yang sama.
Hasilnya ada di `.agent-handoff/naoki-rombak/contact_sheet_r4.png`.
Turnaround pengguna menjadi acuan untuk depan, profil, belakang dan wajah
netral. Baris tawa dan tangis membandingkan kedua render.

Untuk mencoba gerakan dan viseme, buka `/naoki-flat-review.html` di Studio.
Di luar alat lokal, halaman membandingkan V2 live dan R4. Lapisan mata dan
air mata saat ekspresi ekstrem memerlukan penampil Studio. Katalog live
tetap memakai V2 sampai koordinator dan pengguna menyetujui R4.

## Catatan arsip jalur lama (ditolak user)

`build.py` membangun model manusia unlit baru (kepala kotak, rambut jambul
tersapu) dari `references/naoki/naoki-bluey-sheet.webp`, menyalin hierarki 31
tulang dari `naoki_2d.glb`, dan mem-retarget 76 klip. Model ini ditolak
14:36 WIB; commit 2b5d7c9 mengembalikan katalog ke Naoki v2. Klipnya tetap
dipakai sebagai sumber oleh `flatten_v2.py` — hanya sebagai data gerak, bukan
bentuk.
