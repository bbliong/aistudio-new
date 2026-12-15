# Pustaka Scene Gaya Bluey — *Peta Bintang Ruang Tamu*

- **Rangkaian koheren:** `16` shot dalam **1 lokasi tunggal** (Ruang Keluarga Pastel), `960` frame (`40.0` detik @ `24` fps).
- **Pemeran (karakter Halo kita saja):** `Popo` (0,70), `Cupi` (0,96 — heterokromia utuh), `Bambang` (1,18), `Bobol` (0,72).
- **Cakupan framing lengkap (6/6):** Wide (2), Long (2), Medium (3), MCU (4), CU (3), Insert (2).
- **Cakupan angle lengkap (3/3):** Sejajar Mata (9), Rendah (3), Tinggi (4).
- **Kontinuitas sumbu 180°:** Seluruh 16 kamera di sisi selatan (`Y < 0.35`, menghadap `+Y`), arah layar konsisten (`Popo`/`Bobol` kiri → kanan, `Cupi`/`Bambang` kanan → kiri), dengan **3 pasangan eyeline match** (`S04↔S05`, `S08↔S09↔S10`, `S13↔S14`) dan **2 rantai insert** (`S05→S06`, `S11→S12`).
- **Pustaka gerak dipakai:** `21` Action unik dari katalog 71 gerak Popo + rig viseme bicara `SM_Rongga mulut`.
- **Dokumentasi lengkap & panduan pakai ulang:** `docs/SCENE-LIBRARY.md`
- **Generator reproduksibel:** `tools/halo_cats/build_scene_library.py`

## Berkas Paket

- `Scene_Library.blend` — File adegan Blender 5.3 terkompresi (seluruh tekstur ter-pack, 4 rig lengkap Halo cats, 16 kamera persp telephoto, 1 set ruang keluarga pastel).
- `shot.json` — Metadata terstruktur seluruh 16 shot (framing, angle, posisi/target kamera, azimuth/pitch/lens, sumbu 180°, pasangan eyeline, pemeran, Action pustaka, dialog).
- `Ringkas.png` — Contact sheet `4×4` seluruh 16 shot berlabel ID, framing, angle, dan judul beat.
- `Pose.png` — Contact sheet `4×2` detail pasangan eyeline match, sudut rendah/tinggi, dan insert prop.

## Perintah Rebuild & Verifikasi

```bash
BLENDER=/home/bbliong/tools/blender-5.3.0-linux-x64/blender
$BLENDER -b --factory-startup --disable-autoexec --python-exit-code 1 -P tools/halo_cats/build_scene_library.py -- --build
$BLENDER -b --factory-startup --disable-autoexec --python-exit-code 1 -P tools/halo_cats/build_scene_library.py -- --check
```
