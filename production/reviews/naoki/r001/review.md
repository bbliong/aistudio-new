# Tinjauan G1 · Naoki Jahil (`r001`)

- **Keputusan:** `accepted_asset`
- **Paket:** `production/candidates/naoki/r001/` (tidak dimodifikasi selama tinjauan)
- **Hash profil:** `e9bfc377e00705e559af196977fb11b7e3ec1172e69bd86108acf87fb99e2e3d`
- **Hash GLB:** `9f3ddc5d3867b90b51a50065e168c0321a42a304e33a898a0efff31fec2b0763`
- **Hash `.blend`:** `0518683f0fc8852b59a14dbc88e346f0f9cfc62db17ba9dc1a77844dd839dd08`

## Ringkasan Verifikasi Independen

1. **Integritas paket (`READY.json`):** 9/9 berkas cocok SHA-256 tanpa perbedaan.
2. **Validasi kontrak rilis:** `validate-profile.mjs --release` lulus (`state: "candidate"`, `missing: []`).
3. **Round-trip Blender 5.3.1 (`roundtrip.json`):** 5/5 lulus (`bones`, `morphs`, `images`, `clips`, `jahil`).
4. **Pemutar Chrome (`preview.html`):** 20/20 aksi lulus uji dua instans mandiri, scrub maju-mundur, dan reset.
5. **Pemeriksaan visual frame independen (`frames/`):**
   - `g1_jahil_peak.png`: Transisi ke rig Jahil penuh volume, lidah dan tangan utuh, tanpa wajah ganda.
   - `g1_macarena_4125.png`: Kedua lengan dan manset kuning bebas dari pipi, kepala, dan jaket pada `4,125 dtk`.
   - `g1_gangnam_464.png`: Lengan lasso dan tangan kiri di depan dada bebas dari pipi dan hoodie.
   - `g1_cry_peak.png` & `g1_laugh_peak.png`: Kelopak, air mata, blush, dan rongga mulut terbaca bersih.

## Catatan Non-Blocking

- `mouth.MBP` masih berstatus `missing` di `capabilities` — untuk fase dialog C3/C4 gunakan penutupan bibir netral/senyum atau tambahkan morph lip-seal pada revisi aset mendatang bila close-up dialog membutuhkannya.
- Saat menguji impor ulang di Blender, evaluasi setiap trek NLA dari pose istirahat karena pengekspor glTF menghapus kanal skala konstan bernilai rest (di pemutar Three.js `actor.sample()` otomatis mereset ke rest).
