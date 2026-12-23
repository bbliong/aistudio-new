# Tinjauan G1 · Bambang (`r001` — Standar Facial Rig 50+ Kontrol & Audit Deformasi)

- **Keputusan:** `accepted_asset`
- **Paket:** `production/candidates/bambang/r001/`
- **Jumlah kontrol wajah/pose native:** **53 kontrol**
- **Ukuran `Bambang.blend`:** 1.89 MiB (< 5 MiB)
- **Hash profil:** `830f9f8a072d3d68b8c6822f67de464cd25ad5f57c10ec10830ef3e2f4763671`
- **Hash GLB:** `eb941c28027215d7212a2c5a2b24702758e6aa70c878f84ee6ea97abf0516d03`
- **Hash `.blend`:** `8cf7b218bda32b73f1c42cfa8a5f1e08dae715b79e4e6c658d8eef2f6d4d2b4b`

## Ringkasan Verifikasi Independen

1. **Integritas paket (`READY.json`):** 9/9 berkas cocok SHA-256 tanpa perbedaan.
2. **Validasi kontrak rilis:** `validate-profile.mjs --release` lulus (`state: "candidate"`, `missing: []`).
3. **Round-trip Blender 5.3.0 (`roundtrip.json`):** 4/4 lulus (`bones`, `morphs`, `images`, `clips`), 54 tulang utuh.
4. **Audit deformasi sendi (`deformation-audit.json`):** 6/6 pose ekstrem `allStressPosesHealthy: true` + 6 corrective shape keys & rig kontrol animator (`blender/characters/bambang/Bambang_production_rig.blend`).
5. **Pemeriksaan visual 4-pose Chrome WebGL (`frames/g1_r001_face.png`):** Netral, `EyeWide`+`PupilDilate`+`BrowInnerUp`, `LowerLidRaise`+`CheekPuff`+`Smirk`, dan `BrowAngry`+`Laugh` bersih sesuai kanon tanpa klipping.
