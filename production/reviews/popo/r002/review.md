# Tinjauan G1 · Popo (`r002` — Standar Facial Rig 50+ Kontrol)

- **Keputusan:** `accepted_asset`
- **Paket:** `production/candidates/popo/r002/` (`r001` tetap utuh tanpa perubahan)
- **Hash profil:** `ffddaa944f5d2644a4f98912eefdb832a62d3b0e9aac857f59ef39e914d88623`
- **Hash GLB:** `c675e541cd622ff55dd6d69ef446e070d5d47db809ab99794d9cdc916cf17266`
- **Hash `.blend`:** `5c864cb476ef82020d5bd0e3228dc1abd76c05b01eccbad32ccff5fcfc9e819b`

## Ringkasan Verifikasi Independen

1. **Integritas paket (`READY.json`):** 9/9 berkas cocok SHA-256 tanpa perbedaan.
2. **Validasi kontrak rilis:** `validate-profile.mjs --release` lulus (`state: "candidate"`, `missing: []`, **61 kontrol total**, termasuk 25 morph wajah baru).
3. **Round-trip Blender 5.3.0 (`roundtrip.json`):** 4/4 lulus (`bones`, `morphs`, `images`, `clips`), 54 tulang dan 55 morph target utuh.
4. **Pemeriksaan visual 4-pose Chrome WebGL (`frames/g1_r002_face.png`):**
   - **Pose 1 (Netral):** Bulu pipi, bulu dada krem, telinga, mata, dan blush bersih identik dengan `r001`.
   - **Pose 2 (`EyeWide` + `PupilDilate` + `BrowInnerUp` + `mouth.pucker`):** Ekspresi kaget/penasaran terbaca tegas tanpa klipping.
   - **Pose 3 (`LowerLidRaise` + `BrowOuterUp.L`/`BrowDown.R` + `CheekPuff` + `CheekRaise` + `Smirk.L`):** Ekspresi jahil ala Bluey sangat kuat; kelopak bawah melengkung bersih dan pipi gembung lateral bebas dari oklusi blush maupun mata.
   - **Pose 4 (`BrowAngry` + `mouth.tongueOut` + `NoseTwitch` + `BlushPop`):** Alis jahil/tegas, blush menguat, dan hidung bergerak halus tanpa artefak.
