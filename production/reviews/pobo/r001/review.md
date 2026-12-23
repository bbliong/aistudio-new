# Tinjauan G1 · Pobo (`r001` — Standar Facial Rig 50+ Kontrol & Audit Deformasi)

- **Keputusan:** `accepted_asset`
- **Paket:** `production/candidates/pobo/r001/`
- **Jumlah kontrol wajah/pose native:** **53 kontrol**
- **Ukuran `Pobo.blend`:** 1.68 MiB (< 5 MiB)
- **Hash profil:** `15764a17e93221c43b39be3793cef4a5a802c1d5e28314421e27550dcf38a1a2`
- **Hash GLB:** `b8e62465028eb69d73cdf6b9d66420e9e8e087b0619dd61624e243686b0f1baa`
- **Hash `.blend`:** `c86bc7389a98180b2fabde3a9f9a2bf11d280dc96349e6b6cc021353f779ad5a`

## Ringkasan Verifikasi Independen

1. **Integritas paket (`READY.json`):** 9/9 berkas cocok SHA-256 tanpa perbedaan.
2. **Validasi kontrak rilis:** `validate-profile.mjs --release` lulus (`state: "candidate"`, `missing: []`).
3. **Round-trip Blender 5.3.0 (`roundtrip.json`):** 4/4 lulus (`bones`, `morphs`, `images`, `clips`), 54 tulang utuh.
4. **Audit deformasi sendi (`deformation-audit.json`):** 6/6 pose ekstrem `allStressPosesHealthy: true` + 6 corrective shape keys & rig kontrol animator (`blender/characters/pobo/Pobo_production_rig.blend`).
5. **Pemeriksaan visual 4-pose Chrome WebGL (`frames/g1_r001_face.png`):** Netral, `EyeWide`+`PupilDilate`+`BrowInnerUp`, `LowerLidRaise`+`CheekPuff`+`Smirk`, dan `BrowAngry`+`Laugh` bersih sesuai kanon tanpa klipping.
