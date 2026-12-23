# Tinjauan G2 (Pasca Revisi A4) · Pilot Mahkota 18 Detik (`naoki-crown-pilot`)

- **Keputusan:** `accepted_pilot` (siap diperluas ke Gelombang A **A5**: `cupi`, `ireng`, `belang`)
- **Adegan:** `project/movie-generator/scenes/three/naoki-crown-pilot.json` (`18,0 dtk`, `30 fps`, `540 frame`, cut `P1–P6`)
- **Pemeran G1:** `naoki@r001`, `ido@r001`, `popo@r001` (ketiganya `accepted_asset`, SHA-256 terverifikasi di `metrics.json`)
- **Render GPU:** Google Colab T4 (`--vulkan`) via `colab-render-pilot.mjs`

## 1. Perbaikan A4 yang Diverifikasi

1. **2-Link Analytical IK Arm Reach (`arm-reach.js` + `crown_hold_L` sisi kamera):** Tangan kiri Naoki memegang tepi mahkota emas dan menurunkannya langsung ke kepala Ido pada `P5 f395–f399` tanpa siklus induk-anak dan tanpa tabrakan kepala (`worstHandToCrownPctH = 0,7544% H <= 1,0% H`).
2. **Pengunci Tumpuan Kaki Deterministik + Blend `REST` Popo (`P1` & `P3`):** Mengeliminasi geser kaki `AN_Popo_25_glance` dan putaran dini Popo sehingga seluruh tumpuan kaki pada 540 frame mencatat `worstFootHorizPctH = 0,68% H <= 1,0% H` dan `worstFootVertPctH = 0,00% H <= 0,5% H`.
3. **Perapian Profil Senyum Naoki & Dudukan Mahkota (`P6 f488`):** Mahkota duduk pas di antara telinga Ido, senyum profil Naoki bersih tanpa konflik morph ganda.

## 2. Hasil Uji Teknis (`CONTRACT.md` §4 — 5/5 Lulus)

| Uji | Target | Hasil Terukur | Status |
|---|---|---|---|
| Tumpuan mendatar | `<= 1,0% H` | `0,68% H` | **LULUS** |
| Tumpuan vertikal | `<= 0,5% H` | `0,00% H` | **LULUS** |
| Kontak tangan–mahkota (`P5 f395–f399`) | `<= 1,0% H` | `0,7544% H` | **LULUS** |
| Lompatan alih soket (`13,0s` & `13,4s`) | `<= 0,5% H` | `5,88e-9% H` & `4,82e-9% H` | **LULUS** |
| Ketahanan seek 3 siklus | Identik | `seekDeterministic: true` | **LULUS** |

## 3. Hasil Uji Kreatif (Tanpa Suara & Dengan Audio)

- **Mode Blocking Tanpa Suara (`blocking-sheet.png`, `naoki-crown-pilot-blocking.mp4`):**
  1. **Siapa yang tersisih:** Terbaca langsung di `P1` & `P2` — Ido terisolasi di bantal kiri dengan postur membungkuk, telinga turun, dan pandangan merunduk sementara Popo & Naoki bergembira di kanan.
  2. **Kapan Naoki berubah pikiran:** Terbaca di `P3` & `P4` — Naoki berhenti, menoleh ke kiri mengarah ke Ido, lalu melangkah mendekati Ido sambil membawa mahkota.
  3. **Kapan Ido ragu lalu menerima:** Terbaca di `P5` & `P6` — Ido belum langsung tersenyum saat didekati, menunduk malu saat tangan Naoki meletakkan mahkota (`f397–f399`), jeda sejenak, lalu tersenyum lebar (`f488`) diikuti lega Naoki dan sorak Popo belakangan (`f520–f540`).
- **Mode Berakting + Audio (`acting-sheet.png`, `naoki-crown-pilot-acting.mp4`):** Cue audio, viseme `MBP`, jeda hening sebelum `"Aku raja!"`, dan reaksi berjenjang sinkron penuh.

## 4. Catatan Non-Blocking (untuk C6 / G3)

- Audio dialog saat ini adalah animatic sinkron (`naoki-crown-pilot.wav`); ganti dengan rekaman/TTS final sebelum rilis G3.
- Langkah pendekatan Naoki di `P4` dapat diperkaya secara opsional dengan klip jalan `in_place` dari `naoki_meshy_raw_anims` pada migrasi episode C6.
