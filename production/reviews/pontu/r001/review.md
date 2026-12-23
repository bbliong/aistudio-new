# Tinjauan G1 · Pontu (`r001` — Standar Facial Rig 50+ Kontrol & Audit Deformasi)

- **Keputusan:** `accepted_asset`
- **Paket:** `production/candidates/pontu/r001/`
- **Jumlah kontrol wajah/pose native:** **57 kontrol**
- **Ukuran `Pontu.blend`:** 1.81 MiB (< 5 MiB)
- **Hash profil:** `41ebfb99997eb8f93b3aae243a1c5f28d497163930d0e52e0ca16dc34ab37173`
- **Hash GLB:** `d8f6cc024ce7227ad96473aaaa97ad126b0b0d48a1805d75154e46876ee2ca02`
- **Hash `.blend`:** `9e5a49a3cde399cf0b8fd6cb0cd42a816083d99fc4fbaaea2745cb21236f476b`

## Ringkasan Verifikasi Independen

1. **Integritas paket (`READY.json`):** 9/9 berkas cocok SHA-256 tanpa perbedaan.
2. **Validasi kontrak rilis:** `validate-profile.mjs --release` lulus (`state: "candidate"`, `missing: []`).
3. **Round-trip Blender 5.3.0 (`roundtrip.json`):** 4/4 lulus (`bones`, `morphs`, `images`, `clips`), 54 tulang utuh.
4. **Audit deformasi sendi (`deformation-audit.json`):** 6/6 pose ekstrem `allStressPosesHealthy: true` + 6 corrective shape keys & rig kontrol animator (`blender/characters/pontu/Pontu_production_rig.blend`).
5. **Pemeriksaan visual 4-pose Chrome WebGL (`frames/g1_r001_face.png`):** Netral, `EyeWide`+`PupilDilate`+`BrowInnerUp`, `LowerLidRaise`+`CheekPuff`+`Smirk`, dan `BrowAngry`+`Laugh` bersih sesuai kanon tanpa klipping.
