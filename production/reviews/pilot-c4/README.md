# Laporan C4 · Pilot Mahkota 18 Detik (`naoki-crown-pilot`)

- **Adegan:** `project/movie-generator/scenes/three/naoki-crown-pilot.json` (`18,0 dtk`, `30 fps`, `540 frame`, cut `P1–P6`)
- **Beat sheet:** `docs/animation-production/pilot-beat-sheet.md`
- **Pemutar & evaluator:** `project/movie-generator/naoki-crown-pilot.html`, `project/movie-generator/engine/naoki_crown_pilot.js`, `project/movie-generator/engine/naoki_crown_pilot_eval.js`
- **Audio sinkron:** `project/movie-generator/scenes/audio/naoki-crown-pilot.wav` (`18,0 dtk`, `44,1 kHz` stereo PCM; animatic cue sinkron P1–P6)
- **Pipeline render GPU:** `project/movie-generator/tools/colab-render-pilot.mjs` & `colab_render_worker.py` (dijalankan di Google Colab GPU T4 via `colab` CLI, sesi dimatikan otomatis seusai unduh)

## Pemeran & Hash Terverifikasi (Kandidat G1 `accepted_asset`)

| ID | Varian | Revisi | Status | Asset SHA-256 |
|---|---|---|---|---|
| `naoki` | `jahil` | `r001` | `accepted_asset` | `9f3ddc5d3867b90b51a50065e168c0321a42a304e33a898a0efff31fec2b0763` |
| `ido` | `halo_showcase` | `r001` | `accepted_asset` | `28456ac139b690a4ffcba7b992591371f14991d9038de420556c6523b8ace182` |
| `popo` | `halo_showcase` | `r001` | `accepted_asset` | `47212036d88017e87af4d03222cdc19077239af091b0a03b84a89781c371090b` |

## Keluaran Terverifikasi

- **Blocking tanpa suara (kamera tetap per cut):** `naoki-crown-pilot-blocking.mp4` (`1280×720`, `30 fps`, `18,000 dtk`, H.264, `1,39 MB`) & `blocking-sheet.png` (28 frame QA)
- **Versi berakting + audio:** `naoki-crown-pilot-acting.mp4` (`1280×720`, `30 fps`, `18,000 dtk`, H.264 + AAC 44,1 kHz stereo, `2,26 MB`) & `acting-sheet.png` (28 frame QA)
- **Frame kritis:** `frames/acting_f{036,105,199,289,395,396,397,398,399,488,520}.png` & `frames/blocking_f{036,105,199,289,397,488}.png`
- **Metrik 540 frame (`metrics.json`):**
  - `seekDeterministic`: **`true`** (3 siklus maju-mundur identik)
  - `boundaryJumps` perpindahan soket mahkota (`13,0 dtk` & `13,4 dtk`): **`1,19e-8 % H`** & **`1,04e-8 % H`** (**lulus** target `<= 0,5% H`)
  - `worstFootHorizPctH`: `7,34% H` pada `P1 f068` (`popo`, `Foot.R`, sisa gerak `AN_Popo_25_glance`) — perlu dikunci/dirapikan di **G2 / A4** agar `<= 1,0% H`.

## Catatan Terbuka untuk Tinjauan G2 / Revisi A4

1. **Kontak tangan Naoki saat handoff mahkota (`P5 f395–f399`):** Batas alih soket mahkota mulus (`<= 0,5% H`) dan mahkota duduk pas di kepala Ido (`f488`), namun rotasi FK `UpperArm.R` Naoki belum mengantar ujung tangan sampai menyentuh sisi mahkota di tengah busur `13,0–13,4 dtk` — tambahkan 2-link arm reach (`Hand.R` mengikuti posisi mahkota sampai lepas di `13,4 dtk`) di A4.
2. **Tumpuan kaki Popo di P1 (`f068`):** `AN_Popo_25_glance` masih menggeser `Foot.R` sebesar `7,34% H` di interval `2,0–2,4 dtk` — aktifkan kunci kaki/root-anchor pada interval tumpu di A4 agar seluruh tumpuan `<= 1,0% H`.
3. **Dialog audio final:** `naoki-crown-pilot.wav` saat ini adalah audio animatic sinkron (timings & cue sesuai kontrak); ganti dengan rekaman/TTS suara final pada tahap G2 sebelum persetujuan kreatif akhir.
