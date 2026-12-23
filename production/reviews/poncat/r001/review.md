# Tinjauan G1 · Poncat (`r001` — Standar Facial Rig 50+ Kontrol & Audit Deformasi)

- **Keputusan:** `accepted_asset`
- **Paket:** `production/candidates/poncat/r001/`
- **Jumlah kontrol wajah/pose native:** **53 kontrol**
- **Ukuran `Poncat.blend`:** 1.78 MiB (< 5 MiB)
- **Hash profil:** `a199a7782acf8ef0ff6a56cf85038c0237bc9ba8fd6e0d63949c6a3d62b60597`
- **Hash GLB:** `200c8f4118e13225864194fabdc712400e9572ab72347b4f590eb521f4ae11bb`
- **Hash `.blend`:** `243b2da9a4f14319f3183e4d9f63089bf984c39c82849fe2fe1cb16b1b989867`

## Ringkasan Verifikasi Independen

1. **Integritas paket (`READY.json`):** 9/9 berkas cocok SHA-256 tanpa perbedaan.
2. **Validasi kontrak rilis:** `validate-profile.mjs --release` lulus (`state: "candidate"`, `missing: []`).
3. **Round-trip Blender 5.3.0 (`roundtrip.json`):** 4/4 lulus (`bones`, `morphs`, `images`, `clips`), 54 tulang utuh.
4. **Audit deformasi sendi (`deformation-audit.json`):** 6/6 pose ekstrem `allStressPosesHealthy: true` + 6 corrective shape keys & rig kontrol animator (`blender/characters/poncat/Poncat_production_rig.blend`).
5. **Pemeriksaan visual 4-pose Chrome WebGL (`frames/g1_r001_face.png`):** Netral, `EyeWide`+`PupilDilate`+`BrowInnerUp`, `LowerLidRaise`+`CheekPuff`+`Smirk`, dan `BrowAngry`+`Laugh` bersih sesuai kanon tanpa klipping.
