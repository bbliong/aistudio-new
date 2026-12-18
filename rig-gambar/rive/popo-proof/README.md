# Popo — Proof Rive

Proof karakter Popo di Rive: bentuk vektor flat di RML, timeline +
state machine `PopoState`, view model `aksi` (0 Idle, 1 Melambai,
2 Presentasi, 3 Senang, 4 Kaget).

## Alat

- Rive CLI 1.15.0 di server: `~/.rive/bin/rive` (analytics off).
- Runtime web: `@rive-app/canvas-lite` 2.61.0 di `rig-gambar/vendor/rive/`,
  dimuat lazy oleh `rig-gambar/rive-proof.html` (route `/rive-proof`).

## Perintah

```bash
export PATH="$HOME/.rive/bin:$PATH"
python3 build_scene.py        # regenerasi scene.rml dari generator
rive . --verify               # compile check, tanpa akun
rive . --data=aksi=1 --advance=40 --screenshot=/tmp/wave.png
rive login                    # sekali, akun Rive (gratis cukup)
rive . --publish              # menulis build/popo-proof.riv
```

Publish butuh login: tanpa sesi, `--publish` berhenti dan tidak menulis
.riv. Ekspor paket gratis menampilkan splash/watermark Rive.
Halaman `/rive-proof` otomatis memainkan .riv begitu file itu ada;
sebelum itu ia menampilkan `qa-sheet.png` hasil render CLI.
