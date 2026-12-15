# Masalah Bagus Popo — Paket Video Recreate Beat "Bingo"

- **Durasi:** `120.0 detik` (`2880` frame @ `24` fps, `16` shot)
- **Pemeran (karakter Halo kita saja):** `Popo` (0,70), `Bambang` (1,18), `Belang` (0,98), `Bobol` (0,72), `Ido` (0,70)
- **Action pustaka Popo yang dipakai:** `29` Action unik dari pustaka 71 gerak (`studi-gerak`, `gerak-fisik`, `gerak-lari`, `gerak-benda`, `gerak-interaksi`, `gerak-akting`) + rig bicara/viseme 21 shape key `SM_Rongga mulut`.
- **Storyboard lengkap:** `docs/VIDEO-BINGO-RECREATE.md`
- **Generator reproduksibel:** `tools/halo_cats/build_bingo_recreate.py`

## Berkas dalam Paket

- `Bingo_Recreate.blend` — File adegan Blender 5.3 terkompresi (seluruh tekstur ter-pack, 5 rig lengkap, 16 kamera shot, 5 zona latar flat pastel).
- `Bingo_Recreate.mp4` — Video final H.264 24 fps (`404×302`, Cycles OPTIX 42% 4 samples) dengan subtitle Bahasa Indonesia parafrase orisinal.
- `Ringkas.png` — Contact sheet QA `4×4` (16 tile, 1 frame kunci per shot).
- `Pose.png` — Contact sheet QA detail `4×2` (8 frame close-up viseme, ekspresi, & kontak).
- `shot.json` — Metadata teknis 16 shot, daftar Action, dialog, dan cue subtitle.
- `subtitles.srt` — Berkas subtitle SRT sinkron 24 fps.
