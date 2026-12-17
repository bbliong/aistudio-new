# Handoff Puppet Studio untuk AI berikutnya

## Status terbaru — jari terpisah terbaca di ukuran normal (17 Des 2026)

User menilai jari tangan "menempel semua" di showcase. Akar masalahnya keterbacaan, bukan model rusak: takik antar-jari telapak Halo dangkal, garis lekukan concavity hanya jadi bintik sub-piksel, dan tinta pemisah jari Naoki tidak pernah menyala (meta flat `rigType: halo_cat` membuat `uHaloInnerLines == 1`, sedangkan cabang tinta jari mensyaratkan `== 2`).

Perbaikan yang sudah diterapkan ke 11 kucing Halo + Naoki:

1. **Geometri telapak** (`rig-gambar/tools/extract_halo_paw.py::separate_fingers`, diterapkan ke `shared/characters/halo-paw.json`, penanda `"fingerSeparation": 1`): lobus jari bergeser sedikit menjauhi garis pemisah, lembah takik ditarik mundur, permukaan terjepit di garis pemisah. Topologi dan bentuk tangan keseluruhan tidak berubah. Mode `--separate-existing` menerapkan transformasi yang sama ke JSON yang sudah ada (GLB Meshy sumber tidak ada di repo), idempoten.
2. **Re-bake** (`blender/tools/halo_cats/upgrade_halo_paw.py --cats all --force --check`): flag `--force` baru untuk bake ulang kucing yang sudah `halo_paw_baked` (aman: semua di atas ring pergelangan dipertahankan). Spread pose `Buka` diperlebar (fan dari buku jari), dicerminkan di `rig-gambar/engine/halo_paw.js::fitHaloPaw`. Seluruh 11 `<cat>_showcase.glb` diekspor ulang (`export_showcase_assets.py --cats all --cats-only`).
3. **Garis pemisah per-fragment** (`rig-gambar/engine/halo_paw.js::pawCreases`, cache key `halo-paw-4`): garis kontinu di tiga garis pemisah jari dalam koordinat lokal telapak, membungkus depan-belakang sehingga terbaca dari depan dan 3/4; crease concavity jadi shading pendukung. Versi modul dinaikkan (`halo_paw.js?v=4`, `naoki_hands.js?v=4`, `three_2d_stage.js?v=haloPaw4`).
4. **Naoki** (`rig-gambar/engine/three_2d_stage.js` mode `uHaloInnerLines == 3` untuk Naoki flat: seam Halo + tinta sub-ID jari; `rig-gambar/engine/naoki_hands.js`): mesh jari donor yang saling tumpang tindih digeser menyebar sedikit di pose istirahat, shading sisi jari dipertegas.

Catatan: pose istirahat tangan kucing memang profil menyamping (jari bertumpuk di kedalaman) — pemisahan terbaca penuh saat telapak menghadap kamera (klip present/explain/wave) dan sebagai garis+takik di profil.

## Status sebelumnya (Selesai)

Upgrade telapak tangan kucing Halo dari mesh referensi Meshy (`meshy_a5fe6ce7-1263-42c9-aa1e-5811cd52cdf3.glb`) sudah dibake permanen ke seluruh **11 master `.blend`** dan diekspor ulang ke **`<cat>_showcase.glb`** + **`<cat>_showcase_meta.json`** (`"pawBaked": true`). Jalur tangan Naoki tidak disentuh sama sekali.

### Perbaikan & implementasi yang sudah selesai

1. **Perbaikan ekstraksi & proporsi telapak (`rig-gambar/tools/extract_halo_paw.py` -> `shared/characters/halo-paw.json`)**:
   - Orientasi jempol dibalik ke dalam (`-lx` mengarah ke tubuh agar sesuai rig Halo/Bluey, bukan keluar).
   - Lebar jari dan telapak disesuaikan untuk siluet 2D, tonjolan telapak (`Z`) diperhalus/diratakan secukupnya, winding segitiga dibalik konsisten (`bad non-ring edges: 0`, `ring_edges: 32`, volume tertutup positif `+0.005102`), dan vertex interior dihaluskan 3 pass Taubin smoothing tanpa menyusutkan jari.
2. **Generator Blender permanen (`blender/tools/halo_cats/upgrade_halo_paw.py`)**:
   - Memotong pergelangan di `arm_z < 0.894`, menyambung ke ring pergelangan 32-vertex, menjaga grup vertex (`Tinta`, `Hand.L/R`, `Forearm.L/R`, `UpperArm.L/R`, `Shoulder.L/R`), UV, dan seluruh 4 driver tulang `Hand.L/R`.
   - Bobot outline `Tinta` diredam halus (`~0.14`) pada cekungan telapak bagian dalam agar modifier `SOLIDIFY` tidak memunculkan coretan cokelat kotor di tengah telapak.
   - Shape key (`Santai`, `Buka`, `Kepal`, `Tunjuk`, `Genggam`) memakai rotasi engsel per-jari menjaga ketebalan volume di sudut 3/4. Rumus pose & `pawCreases()` di `rig-gambar/engine/halo_paw.js` ikut diselaraskan.
   - Seluruh 11 master `.blend` sebelum upgrade dibackup di `archive/blender-legacy/pre-paw-20261217/`.
   - Ke-11 kucing (`popo`, `cupi`, `bambang`, `belang`, `bobol`, `ido`, `ireng`, `pobi`, `pobo`, `poncat`, `pontu`) sudah di-upgrade (`688` vertex pada `SM_Lengan.L/R`, 4 driver aktif, tekstur ter-pack, heterokromia Cupi terjaga) dan lolos `--check`.
   - Lembar QA visual tersimpan dan sudah diperiksa:
     - `blender/out/paw_qa/popo_paw_qa.png` (5 pose x Depan & 3/4)
     - `blender/out/paw_qa/all_cats_paw_qa.png` (11 kucing Halo pose `Buka`)
3. **Ekspor Showcase GLB & Runtime Three.js (`blender/tools/halo_cats/export_showcase_assets.py`, `rig-gambar/engine/three_2d_stage.js`, `rig-gambar/test/showcase.test.mjs`)**:
   - `export_showcase_assets.py` mendukung `--cats <daftar>` dan menulis `"pawBaked": true` ke `shared/characters/<cat>/<cat>_showcase_meta.json`.
   - `three_2d_stage.js` melewati fetch `/shared/characters/halo-paw.json` dan `fitHaloPaw()` saat `meta.pawBaked` aktif, sambil tetap memanggil `markPawCreases(THREE, obj.geometry)` + `pawCreases(bMat)` (shader `halo-paw-3` berbasis concavity vertex attribute `pawCrease`) serta garis tumpang-tindih jari menekuk pada `COMPOSITE_FRAG` (`uHaloInnerLines == 1`).
   - Untuk **Naoki**, `rig-gambar/engine/naoki_hands.js` memberi ID terpisah per bagian tangan (telapak `0.540`, `jari0..3` `[0.502, 0.514, 0.526, 0.553]`) agar `COMPOSITE_FRAG` (`uHaloInnerLines == 2`) menggambar garis pemisah antar-jari tanpa mengganggu garis lengan/wajah.
   - Ke-11 `<cat>_showcase.glb` sudah diekspor ulang; audit Draco + skinWeight + UV + 4 morph pose + `markPawCreases` (`Popo Lengan.L` rasio lekukan `12.7%`) di `test/showcase.test.mjs` lulus semua.
4. **Pemulihan modul `rig-gambar/engine/` dari `archive/engine/`**:
   - Dipulihkan 7 modul yang sempat hilang: `sfx_plan.js`, `sfx_synth.js`, `captions.js`, `qa_check.js`, `scene_compiler.js`, `ik.js`, dan `motion_retarget.js`.

## File yang diubah / baru di working tree

- `blender/characters/{bambang,belang,bobol,cupi,ido,ireng,pobi,pobo,poncat,pontu,popo}/*.blend` (paw dibake permanen)
- `blender/tools/halo_cats/upgrade_halo_paw.py`
- `blender/tools/halo_cats/export_showcase_assets.py`
- `blender/out/paw_qa/popo_paw_qa.png`, `blender/out/paw_qa/all_cats_paw_qa.png`
- `archive/blender-legacy/pre-paw-20261217/*.blend` (12 backup pra-upgrade)
- `shared/characters/halo-paw.json`
- `shared/characters/<11 halo cats>/<cat>_showcase.glb` & `<cat>_showcase_meta.json`
- `rig-gambar/tools/extract_halo_paw.py`
- `rig-gambar/engine/halo_paw.js`, `rig-gambar/engine/three_2d_stage.js`, `rig-gambar/engine/showcase_catalog.js`
- `rig-gambar/engine/{sfx_plan,sfx_synth,captions,qa_check,scene_compiler,ik,motion_retarget}.js`
- `rig-gambar/engine/naoki_hands.js` (sub-ID terpisah per jari `0.502..0.553`), `rig-gambar/engine/naoki_meshy.js` (tidak diubah)
- `rig-gambar/showcase-karakter.html`
- `rig-gambar/test/showcase.test.mjs`
- `blender/docs/HANDOFF_AI_NEXT.md`

Perubahan pengguna lain tetap dipertahankan tanpa dihapus:
- `.agents/skills/movie-creation/references/shorts-vertical.md`
- `rig-gambar/package-lock.json`

## Verifikasi terakhir

- `node --test test/showcase.test.mjs` (`rig-gambar`): **26/26 lulus** (0 gagal).
- `npm run lint` (`rig-gambar`, `tsc --noEmit`): **lulus** (0 error).
- `npm run build` (`rig-gambar`, `vite build`): **lulus** (`dist/index.html` & `dist/assets/index-DiD76ySg.js`).
- `npm test` (`rig-gambar`, `node --test test/engine.test.mjs`): **58/65 lulus, 7 gagal** (tidak lagi crash import; kegagalan berasal dari test/asset lama yang memang belum ada di branch ini: test #4 `popo_bicara.glb`, #59 DSP lip-sync, #60 Auto SFX planner, #61 `shorts01_demo_balon.json`, #62 `dance_groove`, #63 `drink_sip`, #64 `test_retarget_bluey_intro.json`).
- `blender/test/` (`C:\Program Files\Blender Foundation\Blender 5.3\5.3\python\bin\python.exe -B -m unittest discover -s test -p "test_*.py"`): **50/51 lulus, 1 error** (`test_video_bingo.test_mp4_terverifikasi_ffprobe` gagal `FileNotFoundError` karena `ffprobe` tidak ada di `PATH`). Dengan Python sistem 3.11 tanpa `numpy`: 38 dijalankan, 2 error (`test_naoki_flat` butuh `numpy` + `ffprobe`).

## Cara membuka preview

Dari root project jalankan:

    Set-Location rig-gambar
    npm run preview:studio

Buka http://127.0.0.1:4175/showcase-karakter.html (gunakan `Ctrl + F5` bila browser masih menyimpan cache modul JS/GLB lama).

## Aturan kerja

- Baca `AGENTS.md` sebelum mengubah scene, rig, karakter, atau asset.
- Jangan mengedit jalur tangan Naoki saat mengerjakan katalog kucing Halo.
- Working tree dibiarkan belum di-commit sesuai instruksi agar user bisa mengecek visual di `showcase-karakter.html` terlebih dahulu sebelum commit/push.
