# Tinjauan G1 · Belang (`r001` — Standar Facial Rig 50+ Kontrol & Audit Deformasi)

- **Keputusan:** `accepted_asset`
- **Paket:** `production/candidates/belang/r001/`
- **Jumlah kontrol wajah/pose native:** **57 kontrol**
- **Ukuran `Belang.blend`:** 1.84 MiB (< 5 MiB)
- **Hash profil:** `be30d0e6b9ef155766ea4183a834fd75eadf4e0e0fd1f2244c324e362a78907f`
- **Hash GLB:** `4d1b9ed33a78dd68330adec2f3c88929baa160bf8524f54e4aa21692348e9693`
- **Hash `.blend`:** `5a8b5055334f881059ca5fdb15aa0dfc76e93d1da584e11278c06fa5735ee72b`

## Ringkasan Verifikasi Independen

1. **Integritas paket (`READY.json`):** 9/9 berkas cocok SHA-256 tanpa perbedaan.
2. **Validasi kontrak rilis:** `validate-profile.mjs --release` lulus (`state: "candidate"`, `missing: []`).
3. **Round-trip Blender 5.3.0 (`roundtrip.json`):** 4/4 lulus (`bones`, `morphs`, `images`, `clips`), 54 tulang utuh.
4. **Audit deformasi sendi (`deformation-audit.json`):** 6/6 pose ekstrem `allStressPosesHealthy: true` + 6 corrective shape keys & rig kontrol animator (`blender/characters/belang/Belang_production_rig.blend`).
5. **Pemeriksaan visual 4-pose Chrome WebGL (`frames/g1_r001_face.png`):** Netral, `EyeWide`+`PupilDilate`+`BrowInnerUp`, `LowerLidRaise`+`CheekPuff`+`Smirk`, dan `BrowAngry`+`Laugh` bersih sesuai kanon tanpa klipping.
