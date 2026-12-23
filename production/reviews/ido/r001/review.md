# Tinjauan G1 · Ido (`r001`)

- **Keputusan:** `accepted_asset`
- **Paket:** `production/candidates/ido/r001/` (tidak dimodifikasi selama tinjauan)
- **Hash profil:** `6535ed122e1bbf7ed4168987b094e318667ee3644a7b2003c5bf1f5bd81bb608`
- **Hash GLB:** `28456ac139b690a4ffcba7b992591371f14991d9038de420556c6523b8ace182`
- **Hash `.blend`:** `a4ccfcc7314bd0e9f8d0ab0b5ce39f872d189fd1f407a4ce4efad3a151e334de`

## Ringkasan Verifikasi Independen

1. **Integritas paket (`READY.json`):** 9/9 berkas cocok SHA-256 tanpa perbedaan.
2. **Validasi kontrak rilis:** `validate-profile.mjs --release` lulus (`state: "candidate"`, `missing: []`).
3. **Round-trip Blender 5.3.0 (`roundtrip.json`):** 4/4 lulus (`bones`, `morphs`, `images`, `clips`).
4. **Pemutar Chrome (`preview.html`):** 14/14 gerakan lulus uji dua instans mandiri, scrub maju-mundur, dan reset.
5. **Pemeriksaan visual frame independen (`frames/`):**
   - `g1_run_chase.png`: Pose lari profil samping penuh volume, telinga, ekor, telapak, dan mata utuh; instans acuan tidak terpengaruh.
   - `g1_shy.png`: Kemiringan kepala, blush, ekspresi malu, dan posisi tangan di depan tubuh bersih tanpa artefak.
   - `g1_senyum_menoleh.png`: Putaran kepala, senyum, dan telinga bersih tanpa wajah ganda.

## Catatan Non-Blocking

- Klip `AN_Popo_idle/walk/run/sit` di `halo_showcase_anims` bersifat quadruped sehingga profil kandidat mengarahkan klip bipedal ke `AN_Popo_06_sway`, `AN_Popo_chair`, `AN_Mixamo_Walk`, `AN_Popo_run_chase`, `AN_Popo_leap`, `AN_Popo_49_present`, `AN_Popo_back_to_side` (ditangani sistematis di C3).
