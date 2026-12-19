# Popo — Proof Rive

Proof karakter Popo di Rive v3 (ekspresi hidup + gerak natural):
potongan rig resmi Popo dari
`shared/characters/popo/full-rig/10_semua_potongan_master/` dipakai apa
adanya sebagai ImageAsset, dirakit di RML dan dianimasikan timeline +
state machine `PopoState`, view model `aksi` (0 Idle, 1 Melambai,
2 Presentasi, 3 Senang, 4 Kaget).

Inventaris 37 potongan: 7 kepala ekspresi (01 modular melirik, 02 senyum,
03 tertawa, 04 kaget, 05 sedih, 06 marah, 07 mengantuk), telinga
terpisah 08/09/10, badan 11-14, tangan 15-21, kaki 22-28, ekor 29-32,
kumis 33-35, cakar 36/37. Mata/mulut/alis TIDAK ada sebagai potongan
terpisah, jadi wajah hidup dibangun dari crossfade 6-8 frame antar
kepala 01+08/09 (melirik), 02, 03, 04 + kelopak kedip + blush/alis
overlay tipis. Kepala 05/06/07 belum dipakai di 5 aksi ini.
Gerak natural: easing per segmen (io/out/in/back overshoot/snap),
antisipasi sebelum aksi, follow-through ekor/kepala/lengan, napas +
goyangan badan, tatapan modular mendahului gerakan kepala, timing
organik (durasi 120-240 frame @60fps, tidak metronom).
`build_scene.py` menyalin potongan 50% ke `assets/` lalu menulis
`scene.rml`. Potongan sumber raster PNG, bukan vektor: bentuk/warna
persis desain resmi, tapi path-nya tidak bisa diedit di Rive dan
deformasi hanya transform per potongan (tanpa mesh/bone bending).

## Alat

- Rive CLI 1.15.0 di server: `~/.rive/bin/rive` (analytics off).
- Runtime web: `@rive-app/canvas-lite` 2.61.0 di `rig-gambar/vendor/rive/`,
  dimuat lazy oleh `rig-gambar/rive-proof.html` (route `/rive-proof`).

## Perintah

```bash
export PATH="$HOME/.rive/bin:$PATH"
python3 build_scene.py        # salin aset + regenerasi scene.rml
rive . --verify               # compile check, tanpa akun
rive . --data=aksi=1 --advance=40 --screenshot=/tmp/wave.png
rive login                    # sekali, akun Rive (gratis cukup)
rive . --publish              # menulis build/popo-proof.riv
```

Build lokal tanpa login (`--verify`, `--screenshot`, `--headless-serve`)
berhasil dan membangun .riv unsigned di memori (566.715 byte, terverifikasi
18 Des 2026), tetapi tidak menulis file .riv ke disk. Menulis
`build/popo-proof.riv` lewat `--publish`/`--publish=local` butuh login:
tanpa sesi berhenti dengan "Not logged in" dan tidak menulis file.
Ekspor paket gratis menampilkan splash/watermark Rive.
Halaman `/rive-proof` otomatis memainkan .riv begitu file itu ada;
sebelum itu ia menampilkan `qa-sheet.png` hasil render CLI.

## Status publish

18 Des 2026: sudah login dan ter-publish — `build/popo-proof.riv`
750.094 byte (v3, 18 Des 2026), 0 error. Workspace paket gratis, jadi file memuat
splash Rive (layar hitam beberapa detik pertama di runtime).
Preview interaktif live di https://studio.bbliong.io/rive-proof —
klik kartu aksi mengubah state machine, terverifikasi Chrome headless.
