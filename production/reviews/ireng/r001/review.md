# Tinjauan G1 · Ireng (`r001` — Standar Facial Rig 50+ Kontrol & Audit Deformasi)

- **Keputusan:** `accepted_asset`
- **Paket:** `production/candidates/ireng/r001/`
- **Jumlah kontrol wajah/pose native:** **53 kontrol**
- **Ukuran `Ireng.blend`:** 1.73 MiB (< 5 MiB)
- **Hash profil:** `8edbb01a00c1e6ba78f49a71610e5c673ac9f242101f8ab46f234ad6018638d4`
- **Hash GLB:** `eed68fc6495355168f420d546981ed90a7b40507d6b028ffc0a747bc9a9107ed`
- **Hash `.blend`:** `4c630778846084973ec1768c0226c077d64125e188652983f5947172226cf590`

## Ringkasan Verifikasi Independen

1. **Integritas paket (`READY.json`):** 9/9 berkas cocok SHA-256 tanpa perbedaan.
2. **Validasi kontrak rilis:** `validate-profile.mjs --release` lulus (`state: "candidate"`, `missing: []`).
3. **Round-trip Blender 5.3.0 (`roundtrip.json`):** 4/4 lulus (`bones`, `morphs`, `images`, `clips`), 54 tulang utuh.
4. **Audit deformasi sendi (`deformation-audit.json`):** 6/6 pose ekstrem `allStressPosesHealthy: true` + 6 corrective shape keys & rig kontrol animator (`blender/characters/ireng/Ireng_production_rig.blend`).
5. **Pemeriksaan visual 4-pose Chrome WebGL (`frames/g1_r001_face.png`):** Netral, `EyeWide`+`PupilDilate`+`BrowInnerUp`, `LowerLidRaise`+`CheekPuff`+`Smirk`, dan `BrowAngry`+`Laugh` bersih sesuai kanon tanpa klipping.
