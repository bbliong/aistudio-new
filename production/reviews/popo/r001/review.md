# Tinjauan G1 · Popo (`r001`)

- **Keputusan:** `accepted_asset`
- **Paket:** `production/candidates/popo/r001/` (tidak dimodifikasi selama tinjauan)
- **Hash profil:** `cf4d5db28c3052706405c82e5078ad350cf2f354eae0d0344cc1013978659b6b`
- **Hash GLB:** `47212036d88017e87af4d03222cdc19077239af091b0a03b84a89781c371090b`
- **Hash `.blend`:** `caba69a057f36c375f37c10b526fe08cd20ec83593d220bf841189779a7c745c`

## Ringkasan Verifikasi Independen

1. **Integritas paket (`READY.json`):** 9/9 berkas cocok SHA-256 tanpa perbedaan.
2. **Validasi kontrak rilis:** `validate-profile.mjs --release` lulus (`state: "candidate"`, `missing: []`).
3. **Round-trip Blender 5.3.0 (`roundtrip.json`):** 4/4 lulus (`bones`, `morphs`, `images`, `clips`).
4. **Pemutar Chrome (`preview.html`):** 14/14 gerakan lulus uji dua instans mandiri, scrub maju-mundur, dan reset.
5. **Pemeriksaan visual frame independen (`frames/`):**
   - `g1_run_chase.png`: Pose lari profil samping dengan ekor mengembang, bulu dada, bulu mata, dan telapak kaki utuh.
   - `g1_shy.png`: Kemiringan kepala, blush, dan pose tangan malu bersih tanpa artefak.
   - `g1_senyum_menoleh.png`: Putaran kepala, senyum, dan telinga bersih tanpa wajah ganda.

## Catatan Non-Blocking

- Klip `AN_Popo_idle/walk/run/sit` di `halo_showcase_anims` bersifat quadruped sehingga profil kandidat mengarahkan klip bipedal ke `AN_Popo_06_sway`, `AN_Popo_chair`, `AN_Mixamo_Walk`, `AN_Popo_run_chase`, `AN_Popo_leap`, `AN_Popo_49_present`, `AN_Popo_back_to_side` (ditangani sistematis di C3).
