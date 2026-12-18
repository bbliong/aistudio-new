# Popo — Proof Rive

Proof karakter Popo di Rive v2: potongan rig resmi Popo dari
`shared/characters/popo/full-rig/10_semua_potongan_master/` (02 kepala
senyum, 03 tertawa, 04 kaget, 11 badan, 15/16 tangan, 22/23 kaki,
29 ekor) dipakai apa adanya sebagai ImageAsset, dirakit di RML dan
dianimasikan timeline + state machine `PopoState`, view model `aksi`
(0 Idle kedip, 1 Melambai, 2 Presentasi, 3 Senang, 4 Kaget).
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
580.693 byte, 0 error. Workspace paket gratis, jadi file memuat
splash Rive (layar hitam beberapa detik pertama di runtime).
Preview interaktif live di https://studio.bbliong.io/rive-proof —
klik kartu aksi mengubah state machine, terverifikasi Chrome headless.
