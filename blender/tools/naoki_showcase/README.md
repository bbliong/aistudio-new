# Naoki di showcase

Dua jalur generator di direktori ini:

1. **`flatten_v2.py` (jalur aktif — koreksi user 14:45)**: pertahankan bentuk
   Naoki v2 persis, ratakan rendering-nya jadi 2D flat pastel.
2. `build.py` + `model.py` + `retarget.py` + `asset.py` (arsip): generator model
   showcase hasil rombak yang ditolak user (wajah kotak, rambut gumpalan).
   Ditetapkan 16 Des 2026 — jangan dipakai sebagai acuan bentuk baru.

## Jalankan flatten_v2.py

Dari akar repositori, hanya Python 3 + numpy (tanpa Blender):

```sh
python3 blender/tools/naoki_showcase/flatten_v2.py
cd rig-gambar && node --test test/showcase.test.mjs
cd blender && python3 -B -m unittest discover -s test -p "test_naoki_flat.py"
```

Output:

- `shared/characters/naoki/naoki_2d_flat.glb` — salinan byte `naoki_2d.glb`
  dengan 4 tekstur bake kuantisasi flat (Mata/Jaket/Kepala/Tangan → 4-7 warna
  pastel solid), 20 morph mulut baru, 76 klip retarget terkonversi ke bind v2,
  dan kanal weights mulut Dance tetap utuh.
- `shared/characters/naoki/naoki_2d_flat_meta.json` — tinta cokelat tua
  `[0.39, 0.20, 0.14]` seperti kucing Halo, outline 1.5px, steppedFps 0,
  `defaultClip` Dance, `mouthShapes` 20, `handShapes` kosong (jujur: v2 tidak
  punya morph jari).

Bentuk v2 dijamin tidak berubah: mesh Draco, sendi, inverse bind, dan dua
morph mulut asli dibandingkan byte-per-byte dengan `naoki_2d.glb` oleh
generator maupun `blender/test/test_naoki_flat.py`.

## Cara kerja flattening

- Tekstur bake Cycles adalah sumber "rasa 3D" pada v2 (gradasi lembut,
  specular, AO). K-means keras dengan bibit warna dominan memetakan tiap
  piksel ke salah satu K warna solid — palet v2 (aprikot, biru langit, trim
  oranye, murid gelap) dipertahankan, hanya gradasinya yang hilang.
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

Membuka `naoki-flat-review.html?sheet=1` di Chrome headless (CDP WebSocket
minimal, tanpa dependensi npm), menunggu halaman membangun contact sheet
`SEBELUM (v2 live) vs SESUDAH (v2 flat)` berdampingan — depan full, close-up
wajah, profil, tertawa (EX), menangis (EX) — lalu menyimpan
`.agent-handoff/naoki-rombak/contact_sheet_v1.png`. Review interaktif:
`/naoki-flat-review.html` (ganti meta, 76 klip, 5 ekstrem, ketik dialog untuk
uji viseme ID). Katalog live TIDAK berubah sampai koordinator menyetujui;
aktivasi hanya mengganti `metaUrl`/`danceMetaUrl` entri naoki di
`rig-gambar/engine/showcase_catalog.js` ke `naoki_2d_flat_meta.json`.

## Catatan arsip jalur lama (ditolak user)

`build.py` membangun model manusia unlit baru (kepala kotak, rambut jambul
tersapu) dari `references/naoki/naoki-bluey-sheet.webp`, menyalin hierarki 31
tulang dari `naoki_2d.glb`, dan mem-retarget 76 klip. Model ini ditolak
14:36 WIB; commit 2b5d7c9 mengembalikan katalog ke Naoki v2. Klipnya tetap
dipakai sebagai sumber oleh `flatten_v2.py` — hanya sebagai data gerak, bukan
bentuk.
