# Tinjauan G1 · Naoki (`r002` — Standar Facial Rig 50+ Kontrol)

- **Keputusan:** `accepted_asset`
- **Paket:** `production/candidates/naoki/r002/` (`r001` tetap utuh tanpa perubahan)
- **Hash profil:** `ca6091bb78c4a3bf3d2435ca57ae7d9e05e761c6655fcaec7c7457660e9f4136`
- **Hash GLB:** `4c597fb0cc80a1826cdfd30508bded94f18b4b8f057f677538d86ba279a906a4`
- **Hash `.blend`:** `489853afa3708a226872977d407a6a151fe997b78a2a2dcab8c0916cbb011a5d`

## Ringkasan Verifikasi Independen

1. **Integritas paket (`READY.json`):** 9/9 berkas cocok SHA-256 tanpa perbedaan.
2. **Validasi kontrak rilis:** `validate-profile.mjs --release` lulus (`state: "candidate"`, `missing: []`, **58 kontrol total**, termasuk 15 morph wajah baru dan `mouth.MBP` berstatus `native`).
3. **Round-trip Blender 5.3.0 (`roundtrip.json`):** 5/5 lulus (`bones`, `morphs`, `images`, `clips`, `jahil`). Seluruh 14 klip internal dan urutan `Senyum ke Jahil Asli` utuh tanpa pergeseran UV, tekstur, atau weight skinning.
4. **Pemeriksaan visual 4-pose Chrome WebGL (`frames/g1_r002_face.png`):**
   - **Pose 1 (Netral):** Siluet kepala, mata, hoodie, dan wajah bersih identik dengan acuan `r001`.
   - **Pose 2 (`EyeWide` + `PupilDilate` + `BrowInnerUp` + `mouth.pucker`):** Mata melebar dan pupil membesar sepanjang kontur bola mata tanpa klipping sklera; bibir mengerucut bersih.
   - **Pose 3 (`LowerLidRaise` + `BrowOuterUp.L` + `CheekPuff` + `Smirk.R`):** Kelopak bawah terangkat halus, alis asimetris, pipi gembung di bawah soket mata tanpa klipping, dan seringai satu sisi terbaca jelas.
   - **Pose 4 (`LowerLidRaise` + `CheekRaise` + `mouth.MBP`):** Menutup catatan non-blocking `r001` — morph `mouth.MBP` native menghasilkan garis bibir bilabial tertutup rapat yang bersih.
