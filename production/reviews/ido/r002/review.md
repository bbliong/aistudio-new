# Tinjauan G1 · Ido (`r002` — Standar Facial Rig 50+ Kontrol)

- **Keputusan:** `accepted_asset`
- **Paket:** `production/candidates/ido/r002/` (`r001` tetap utuh tanpa perubahan)
- **Hash profil:** `5ec2f6d946429f16ac06e1f6a30dfe8a7e540dbdd412670cb00446b5b29457d6`
- **Hash GLB:** `7c87c64028991f60ccd394d57dc69d8a8e422389eb812916449f06ba326c0ca4`
- **Hash `.blend`:** `1ed9a06485285eabf757efc6f8ec394569d67f8ba7d570fa20f461f40c5ca93a`

## Ringkasan Verifikasi Independen

1. **Integritas paket (`READY.json`):** 9/9 berkas cocok SHA-256 tanpa perbedaan.
2. **Validasi kontrak rilis:** `validate-profile.mjs --release` lulus (`state: "candidate"`, `missing: []`, **61 kontrol total**, termasuk 25 morph wajah baru: alis asimetris, mata melebar/kelopak bawah/pupil, pipi/blush, hidung, dan mulut pucker/stretch/cry/tongueOut).
3. **Round-trip Blender 5.3.0 (`roundtrip.json`):** 4/4 lulus (`bones`, `morphs`, `images`, `clips`), 54 tulang dan 55 morph target utuh.
4. **Pemeriksaan visual 4-pose Chrome WebGL (`frames/g1_r002_face.png`):**
   - **Pose 1 (Netral):** Mata, garis tepi, pola bulu calico, telinga, dan blush identik dengan acuan `r001`.
   - **Pose 2 (`EyeWide` + `PupilDilate` + `BrowInnerUp` + `mouth.pucker`):** Mata melebar dengan pupil membesar dan alis dalam terangkat (ekspresi kaget/memohon) tanpa sobekan mesh.
   - **Pose 3 (`LowerLidRaise` + `BrowOuterUp.L`/`BrowDown.R` + `CheekPuff` + `CheekRaise` + `Smirk.L`):** Kelopak bawah melengkung hangat ala Bluey, pipi menggembung secara lateral (`dY = 0`) tanpa menutupi blush maupun tepi mata.
   - **Pose 4 (`BrowAngry` + `mouth.cry` + `NoseTwitch` + `BlushPop`):** Alis menukik, blush menguat, dan bentuk mulut sedih/menahan tangis terbaca jelas tanpa dialog.
