# Tinjauan G1 · Cupi (`r001` — Standar Facial Rig 50+ Kontrol & Audit Deformasi)

- **Keputusan:** `accepted_asset`
- **Paket:** `production/candidates/cupi/r001/`
- **Jumlah kontrol wajah/pose native:** **57 kontrol**
- **Ukuran `Cupi.blend`:** 1.77 MiB (< 5 MiB)
- **Hash profil:** `6e0909edf5aa33735b5b9f78fcb2e9a304f41a0868e2af5567acae238481c9f2`
- **Hash GLB:** `ef77e4d5ce5d22f4cef5bb4b1786ba5b7371f55e6c858a01931f616d4d3109ef`
- **Hash `.blend`:** `56092969bdd1a4886469b0aa15bbb9dded500649b322f4c811c127a87215c473`

## Ringkasan Verifikasi Independen

1. **Integritas paket (`READY.json`):** 9/9 berkas cocok SHA-256 tanpa perbedaan.
2. **Validasi kontrak rilis:** `validate-profile.mjs --release` lulus (`state: "candidate"`, `missing: []`).
3. **Round-trip Blender 5.3.0 (`roundtrip.json`):** 4/4 lulus (`bones`, `morphs`, `images`, `clips`), 54 tulang utuh.
4. **Audit deformasi sendi (`deformation-audit.json`):** 6/6 pose ekstrem `allStressPosesHealthy: true` + 6 corrective shape keys & rig kontrol animator (`blender/characters/cupi/Cupi_production_rig.blend`).
5. **Pemeriksaan visual 4-pose Chrome WebGL (`frames/g1_r001_face.png`):** Netral, `EyeWide`+`PupilDilate`+`BrowInnerUp`, `LowerLidRaise`+`CheekPuff`+`Smirk`, dan `BrowAngry`+`Laugh` bersih sesuai kanon tanpa klipping.
