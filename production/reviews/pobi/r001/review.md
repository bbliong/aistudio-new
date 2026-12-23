# Tinjauan G1 · Pobi (`r001` — Standar Facial Rig 50+ Kontrol & Audit Deformasi)

- **Keputusan:** `accepted_asset`
- **Paket:** `production/candidates/pobi/r001/`
- **Jumlah kontrol wajah/pose native:** **53 kontrol**
- **Ukuran `Pobi.blend`:** 1.71 MiB (< 5 MiB)
- **Hash profil:** `641b41d45cfbd39edcddb59b2cdce9b2c3a4e0a165aa7018ae08c8f156669477`
- **Hash GLB:** `9146a50fdd5c690925293f317bfe4b812ff64c21f705bc434a691416e337a9e9`
- **Hash `.blend`:** `7b90be0572266f330cf3741e5fb634cd57f0632358a1a0c4bfdd6e92126ca18c`

## Ringkasan Verifikasi Independen

1. **Integritas paket (`READY.json`):** 9/9 berkas cocok SHA-256 tanpa perbedaan.
2. **Validasi kontrak rilis:** `validate-profile.mjs --release` lulus (`state: "candidate"`, `missing: []`).
3. **Round-trip Blender 5.3.0 (`roundtrip.json`):** 4/4 lulus (`bones`, `morphs`, `images`, `clips`), 54 tulang utuh.
4. **Audit deformasi sendi (`deformation-audit.json`):** 6/6 pose ekstrem `allStressPosesHealthy: true` + 6 corrective shape keys & rig kontrol animator (`blender/characters/pobi/Pobi_production_rig.blend`).
5. **Pemeriksaan visual 4-pose Chrome WebGL (`frames/g1_r001_face.png`):** Netral, `EyeWide`+`PupilDilate`+`BrowInnerUp`, `LowerLidRaise`+`CheekPuff`+`Smirk`, dan `BrowAngry`+`Laugh` bersih sesuai kanon tanpa klipping.
