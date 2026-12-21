# Evaluasi Gerakan — pilih klip untuk pustaka FBX

[Buka halaman evaluasi](evaluasi-gerakan.html) · manifest: [`shared/animations/showcase_all_manifest.json`](../shared/animations/showcase_all_manifest.json) · pilihan terarsip: [`shared/animations/evaluasi_pilihan.json`](../shared/animations/evaluasi_pilihan.json)

Halaman ini menyajikan **seluruh klip animasi kucing Halo** dalam grid kartu dengan poster 3D hidup (dirender langsung dari `popo_showcase.glb` via Three.js), lengkap dengan tombol **✓ Simpan / ✗ Buang** per klip. Hasil penandaan menjadi satu keputusan tunggal: **FBX kanonik hanya memuat klip yang ✓** — klip ✗ dihapus dari FBX, showcase, dan manifest.

## Status saat ini (19 Des 2026)

- **154 klip tersimpan** di `shared/animations/halo_animations_all.fbx` (42 MB) — FBX kanonik 1-file untuk 11 kucing Halo
- 150 klip dibuang: 5 gerak lama, 125 Katalog200 (mayoritas ekspresi D & adegan C), 20 Mesh2Motion versi lama (sudah tergantikan retarget `hewan-cc0`)
- Distribusi tersisa: Mixamo 30 · Katalog200 25 · Lari/Lompat 18 · Kucing CC0 10 · Monster 10 · Rubah 8 · Benda 13 · Interaksi 13 · Studi 6 · Fisik 6 · Akting 6 · Ekstrem 5 · Kucing 4

## Cara memakai halaman

1. Buka `evaluasi-gerakan.html` lewat salah satu server dev:
   - `http://127.0.0.1:4175/evaluasi-gerakan.html` (server preview) — **pilih satu origin dan konsisten**, karena pilihan tersimpan di `localStorage` per-origin
   - `http://localhost:3000/evaluasi-gerakan.html` (server dev `cd rig-gambar && npm run dev`)
2. **Klik kartu** → gerakan diputar live di panel kiri (drag = putar, scroll = zoom)
3. **Tandai**: tombol besar **✓ Simpan** / **✗ Buang** di tiap kartu. Default semua = ✓; tidak ada yang hilang sebelum ditandai ✗ secara eksplisit. Pilihan tersimpan otomatis (`localStorage["evaluasi_gerakan_v1"]`), aman di-refresh
4. Gunakan chip kategori + kotak cari untuk mempersempit (mis. buka "Monster (10)" saat menilai monster)
5. Selesai → **"Unduh JSON pilihan"** (`evaluasi_gerakan_pilihan.json`) atau **"Salin daftar ✓"**

## Skema JSON pilihan

```json
{
  "keep": ["AN_Popo_wake", "AN_Mixamo_Walk", "..."],
  "drop": ["K200_A01_DudukTegakMenatapKamera", "M2M_walk", "..."],
  "savedAt": "2026-12-19T14:36:38.629Z"
}
```

## Alur rebuild setelah penandaan baru

Salin JSON pilihan ke `shared/animations/evaluasi_pilihan.json`, lalu dari root repositori:

```powershell
$bl = 'C:/Program Files/Blender Foundation/Blender 5.3/blender.exe'

# 1. Rebuild FBX + GLB hanya dari klip "keep" (Popo.blend tidak pernah diubah)
& $bl -b --factory-startup --disable-autoexec --python-exit-code 1 `
  blender/characters/popo/Popo.blend `
  -P blender/tools/halo_cats/export_selected_fbx.py -- `
  shared/animations/evaluasi_pilihan.json `
  shared/animations/halo_animations_selected.fbx `
  --glb shared/animations/halo_animations_selected.glb

# 2. Jadikan kanonik
Copy-Item shared/animations/halo_animations_selected.fbx shared/animations/halo_animations_all.fbx -Force

# 3. Merge ke 11 showcase GLB (klip ✗ hilang dari showcase)
node rig-gambar/tools/merge_showcase_glbs.mjs --halo-src shared/animations/halo_animations_selected.glb

# 4. Regen manifest showcase (otomatis membaca daftar drop dari evaluasi_pilihan.json)
node rig-gambar/tools/build_showcase_manifest.mjs
```

Hard-refresh halaman showcase (`Ctrl+Shift+R`) — angka tab "Gerakan (n)" dan chip kategori ikut berubah.

## Bagaimana mekanismenya bekerja

- **Sumber klip**: `blender/characters/popo/Popo.blend` memuat seluruh 305 Action di `ARM_Popo` (arsip lengkap — tidak pernah diubah oleh evaluasi; klip ✗ tetap ada di file master ini)
- **`export_selected_fbx.py`**: buka Popo.blend → sisakan hanya klip `keep` → 1 track NLA per Action → export FBX armature murni (bake step 2) + GLB animasi-only (`--glb`)
- **`merge_showcase_glbs.mjs`**: menimpa animasi di 11 `shared/characters/<cat>/<cat>_showcase.glb` dengan isi GLB library, pencocokan tulang ketat lewat `skins[0].joints`
- **`build_showcase_manifest.mjs`**: membaca `evaluasi_pilihan.json` dan menyaring klip `drop` dari semua sumber manifest (Halo 71+5, Mixamo, Katalog200, Mesh2Motion, pack `hewan-cc0`) sebelum menulis `showcase_all_manifest.json`
- **Test**: `rig-gambar/test/showcase.test.mjs` mengunci angka (154 GLB / 154 manifest) — perbarui bila jumlah pilihan berubah

## Catatan & batasan

- Poster kartu dibuat progresif (beberapa detik awal masih gelap, lalu terisi sendiri); klik kartu memprioritaskan posternya
- Screenshot halaman tidak menangkap canvas WebGL (keterbatasan capture, bukan bug) — di layar preview selalu tampil
- **Naoki memakai pipeline sendiri** (`naoki_evaluasi_pilihan.json`): `naoki_showcase_anims.glb` kini memuat **786 animasi** (648 klip Meshy AI hasil `rig-gambar/tools/retarget_meshy_bulk.mjs` + 137 skeletal lama + 1 morph mulut); `naoki_animations_all.fbx` masih berisi 329 klip lama. Retarget 648 klip Meshy AI memakai batch `rig-gambar/tools/meshy-auto/` → `retarget_meshy_bulk.mjs` → `build_showcase_manifest.mjs`; klip monster/rubah belum di-retarget ke Naoki.
- Halaman evaluasi hanya membaca manifest — klip yang sudah dibuang tidak muncul lagi kecuali `evaluasi_pilihan.json` dipulihkan dan langkah 1–4 dijalankan ulang
