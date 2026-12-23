# Tinjauan G1 · Bobol (`r001` — Standar Facial Rig 50+ Kontrol & Audit Deformasi)

- **Keputusan:** `accepted_asset`
- **Paket:** `production/candidates/bobol/r001/`
- **Jumlah kontrol wajah/pose native:** **57 kontrol**
- **Ukuran `Bobol.blend`:** 1.93 MiB (< 5 MiB)
- **Hash profil:** `aae084ae9bdaa5e22c0ac584f0e998c155c1c0e023cd32dc714f299e577b0651`
- **Hash GLB:** `68d788a24362705f0c823416c5555d3497f04e6c5524e6f0ab5731558b147ebc`
- **Hash `.blend`:** `d21085bdd3b9d9089e05f143f4d36035e5b3257c5c291b7a5f84b9fcd0ca2cbc`

## Ringkasan Verifikasi Independen

1. **Integritas paket (`READY.json`):** 9/9 berkas cocok SHA-256 tanpa perbedaan.
2. **Validasi kontrak rilis:** `validate-profile.mjs --release` lulus (`state: "candidate"`, `missing: []`).
3. **Round-trip Blender 5.3.0 (`roundtrip.json`):** 4/4 lulus (`bones`, `morphs`, `images`, `clips`), 54 tulang utuh.
4. **Audit deformasi sendi (`deformation-audit.json`):** 6/6 pose ekstrem `allStressPosesHealthy: true` + 6 corrective shape keys & rig kontrol animator (`blender/characters/bobol/Bobol_production_rig.blend`).
5. **Pemeriksaan visual 4-pose Chrome WebGL (`frames/g1_r001_face.png`):** Netral, `EyeWide`+`PupilDilate`+`BrowInnerUp`, `LowerLidRaise`+`CheekPuff`+`Smirk`, dan `BrowAngry`+`Laugh` bersih sesuai kanon tanpa klipping.
