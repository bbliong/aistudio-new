# Mixamo × Semua Karakter Halo

Retarget **30 klip Mixamo** dari dataset
[`tanish434/Mixamo-Animations-Characters`](https://huggingface.co/datasets/tanish434/Mixamo-Animations-Characters)
(skeleton Mixamo 65 tulang `mixamorig:*`) ke **11 kucing Halo + Naoki**.

**Hub galeri:** https://studio.bbliong.io/shared/animations/mixamo/

## Kenapa bisa untuk semua karakter sekaligus

Semua 11 kucing Halo dibangun dari template rig yang sama. Verifikasi otomatis
(`blender -b --python` + skrip hash rest-pose) membuktikan armature tiap karakter
**identik byte-per-byte**: 54 tulang, nama sama, rest pose sama (hash
`cbff6c5f747f9670` — `Root`, `Hips`, `Spine`, `Chest`, `Head`, `IK_Foot.L/R`,
`Pole_Knee.L/R`, 16 tulang jari, ekor, gaze). Karena itu 30 Action `AN_Mixamo_*`
yang di-bake di `Pobo_Mixamo_Pack.blend` cukup **di-append** ke master tiap
karakter — hasil gerakannya persis sama, tanpa retarget ulang.

**Naoki** (rig manusia, 47 tulang) satu keluarga template dengan kucing Halo
(nama tulang sama, tanpa ekor/telinga, ada tambahan `Neck`; IK tangan
`Einfluence 0`, kaki IK aktif), tetapi skala & proporsinya beda, jadi dia
**di-retarget sendiri** — bukan append:

```sh
blender -b blender/characters/naoki/Naoki.blend --disable-autoexec \
  --python blender/characters/naoki/mixamo/retarget_mixamo.py -- \
  --pack blender/characters/naoki/mixamo/Naoki_Mixamo_Pack.blend auto shared/animations/mixamo/source/*.fbx
```

Skripnya adaptasi dari retarget Pobo: mapping ditambah `mixamorig:Neck → Neck`,
skala `K` dihitung otomatis dari tinggi pinggul rest (hasil `K ≈ 0.353`), dan
ambang in-place diskalakan supaya 7 klip lokomosi yang sama jadi in-place.
Viewer `naoki_mixamo.glb` = salinan `naoki_final.glb` produksi (badan Meshy
ber-tekstur + rig jari; partner Ido yang ikut tertanam di GLB yang sama
dan seluruh mesh non-badan disembunyikan lewat `excludeNodes` + `onlyMeshes`, sama seperti `partner.removeFromParent()` + `layers.disableAll()` di `three_2d_stage.js`) + 30 animasi hasil pemetaan langsung dari evaluasi
`ARM_Naoki`. Skeleton GLB (skin0, bawaan Meshy) punya konvensi rest/bind sendiri
(rotasi rest node ≈ identity) yang berbeda dari rig `ARM_Naoki` (rest rotX ~90°),
sehingga transfer rotasi memakai delta-world dari rest:
`W_target = C(W_eval) · C(W_rest)⁻¹ · W_bind_glb` — bebas konvensi sumbu tulang,
identik di rest, dan diverifikasi posisi (hips/spine/head/IK) cocok dengan
evaluasi pack sampai ~0,1 mm. Translasi Hips/IK/Pole = posisi
armature-space y-up, konvensi sama dengan klip katalog.

Pack `Pobo` sendiri dibuat dengan retarget penuh (FK delta rotasi + IK target kaki,
root-motion dibuang untuk klip lokomosi); detail metodologinya ada di
`blender/characters/pobo/mixamo/README.md`.

## Galeri per karakter

| Karakter | Galeri online | Pack `.blend` | GLB viewer |
|---|---|---|---|
| Popo | https://studio.bbliong.io/blender/characters/popo/mixamo/index.html | `blender/characters/popo/mixamo/Popo_Mixamo_Pack.blend` | `popo_mixamo.glb` |
| Bambang | https://studio.bbliong.io/blender/characters/bambang/mixamo/index.html | `blender/characters/bambang/mixamo/Bambang_Mixamo_Pack.blend` | `bambang_mixamo.glb` |
| Belang | https://studio.bbliong.io/blender/characters/belang/mixamo/index.html | `blender/characters/belang/mixamo/Belang_Mixamo_Pack.blend` | `belang_mixamo.glb` |
| Bobol | https://studio.bbliong.io/blender/characters/bobol/mixamo/index.html | `blender/characters/bobol/mixamo/Bobol_Mixamo_Pack.blend` | `bobol_mixamo.glb` |
| Cupi | https://studio.bbliong.io/blender/characters/cupi/mixamo/index.html | `blender/characters/cupi/mixamo/Cupi_Mixamo_Pack.blend` | `cupi_mixamo.glb` |
| Ido | https://studio.bbliong.io/blender/characters/ido/mixamo/index.html | `blender/characters/ido/mixamo/Ido_Mixamo_Pack.blend` | `ido_mixamo.glb` |
| Ireng | https://studio.bbliong.io/blender/characters/ireng/mixamo/index.html | `blender/characters/ireng/mixamo/Ireng_Mixamo_Pack.blend` | `ireng_mixamo.glb` |
| Pobi | https://studio.bbliong.io/blender/characters/pobi/mixamo/index.html | `blender/characters/pobi/mixamo/Pobi_Mixamo_Pack.blend` | `pobi_mixamo.glb` |
| Pobo | https://studio.bbliong.io/blender/characters/pobo/mixamo/index.html | `blender/characters/pobo/mixamo/Pobo_Mixamo_Pack.blend` | `pobo_mixamo.glb` |
| Poncat | https://studio.bbliong.io/blender/characters/poncat/mixamo/index.html | `blender/characters/poncat/mixamo/Poncat_Mixamo_Pack.blend` | `poncat_mixamo.glb` |
| Pontu | https://studio.bbliong.io/blender/characters/pontu/mixamo/index.html | `blender/characters/pontu/mixamo/Pontu_Mixamo_Pack.blend` | `pontu_mixamo.glb` |
| Naoki | https://studio.bbliong.io/blender/characters/naoki/mixamo/index.html | `blender/characters/naoki/mixamo/Naoki_Mixamo_Pack.blend` | `naoki_mixamo.glb` |

> Naoki (rig manusia) **ikut paket** — karena masih satu keluarga template rig,
> retargetnya dijalankan terpisah dengan skala `K` otomatis (lihat di atas), bukan
> append Action seperti kucing Halo.

## Isi folder

| File | Keterangan |
|---|---|
| `index.html` | **Hub** galeri semua karakter (tautan ke 11 galeri kucing + Naoki). |
| `viewer.js` | Engine galeri bersama (CSS + material unlit + outline composite mask/depth gaya showcase + poster lazy + filter/cari/seek). Dipakai lewat `initMixamoViewer(cfg)` dari shell tiap karakter; mendukung rig kucing (tekstur `Body_Outline.png` per karakter) dan rig manusia Naoki (`outlineTexture: null` + `outlineColor`, mask two-sided). |
| `source/*.fbx` | 30 klip FBX sumber dari dataset (±15 MB, dipakai bersama semua karakter). |
| `blender/characters/<cat>/mixamo/index.html` | Shell galeri per karakter (±8,5 KB; konfigurasi + markup, engine dari `viewer.js`). |
| `blender/characters/<cat>/mixamo/gallery.json` | Metadata 30 klip per karakter (judul, kategori, durasi, tautan FBX sumber di folder shared). |
| `blender/characters/<cat>/mixamo/<Nama>_Mixamo_Pack.blend` | **Paket utama per karakter**: master karakter + 30 Action `AN_Mixamo_*` (fake user, aktif default `AN_Mixamo_ChickenDance` 1–115). Master `.blend` tidak pernah diubah. |
| `blender/characters/<cat>/mixamo/<cat>_mixamo.glb` | GLB viewer: **identik dengan `shared/characters/<cat>/<cat>_showcase.glb`** (node/material/skin JSON sama, tekstur byte-identik, subsurf Kepala/Hidung, tanpa mesh `hide_render`/shell outline) + 30 animasi ter-bake. Untuk Naoki: salinan `naoki_final.glb` produksi (partner Ido disembunyikan) + 30 animasi hasil pemetaan. |
| `blender/characters/<cat>/mixamo/<Nama>_Mixamo_Pack_manifest.json` | Metadata bake per karakter. |
| `blender/tools/mixamo/build_all_mixamo_packs.py` | Skrip builder: append 30 Action dari pack Pobo ke tiap master kucing → save-as pack → ekspor GLB showcase. |
| `blender/characters/naoki/mixamo/retarget_mixamo.py` | Retarget Mixamo khusus Naoki (rig manusia): mapping + `Neck`, `K` otomatis, ambang in-place diskalakan. |

> Viewer tiap karakter butuh WebGL + Three.js vendor di `/vendor/three/` (sudah ada di server studio).
> Jangan buka `index.html` langsung dari disk (`file://`); browser memblokir modul & model.
> Halaman lama yang pernah ter-cache bisa memakan waktu sampai 24 jam — pakai Ctrl+F5.

## Cara memakai di Blender

1. Buka `<Nama>_Mixamo_Pack.blend` (aktif default `AN_Mixamo_ChickenDance`, frame 1–115).
2. Klik armature karakter → **Dope Sheet → Action Editor** → pilih Action `AN_Mixamo_*`.
3. Samakan **Frame End** timeline dengan panjang klip (lihat tabel di galeri/README Pobo;
   mis. Gangnam Style 1–298, Walk 1–25). Blender tidak otomatis mengubahnya saat ganti Action.
4. Action katalog asli karakter (mis. NLA `Gerak Popo` di Popo) tetap ada di pack;
   kosongkan Action aktif bila ingin kembali ke NLA.

## Menambah karakter/klip baru

- **Semua kucing Halo berikutnya** (rig template sama): jalankan
  ```sh
  /home/bbliong/tools/blender-5.3.0-linux-x64/blender -b --disable-autoexec \
    --python blender/tools/mixamo/build_all_mixamo_packs.py -- --cats <id>
  ```
  lalu salin shell `index.html` + `gallery.json` karakter lain dan sesuaikan field
  `character`, `pack`, `glb` (atau jalankan ulang skrip generator web).
- **Klip Mixamo baru**: unduh FBX ke `shared/animations/mixamo/source/`, lalu retarget
  dengan `blender/characters/pobo/mixamo/retarget_mixamo.py` (mode pack menambah Action
  baru ke `Pobo_Mixamo_Pack.blend`), kemudian jalankan builder di atas agar semua
  karakter mendapat Action yang sama.

## Catatan & batasan

- Retarget generik (delta rotasi FK + IK target kaki, skala `K = 0.66`), belum disetel
  manual per klip; proporsi chibi bikin gerakan ekstrem (tendangan tinggi, lompatan)
  terlihat beda dari aslinya.
- Ekspresi wajah/ekor/telinga/gaze belum dianimasikan paket Mixamo. Morph target tetap
  ikut diekspor di GLB (sama seperti `<cat>_showcase.glb`), hanya tidak digerakkan.
- GLB tiap karakter diekspor **tanpa Draco** supaya viewer tidak butuh decoder;
  satu-satunya perbedaan geometri vs `<cat>_showcase.glb` adalah kuantisasi Draco
  (umumnya ≤1 vertex per mesh, jumlah triangle sama). Pengecualian: `ido` —
  `ido_showcase.glb` dibuat dari revisi master yang lebih lama; master `Ido.blend`
  terbaru menyederhanakan `Blush.L/R` (−7/−2 vertex, triangle & bounding box sama persis),
  dan GLB baru mengikuti master terbaru.
- Master `.blend` tiap karakter tidak pernah disimpan ulang oleh skrip (hanya
  `save_as` ke path pack baru).
- Animasi & karakter Mixamo terikat lisensi Adobe Mixamo Terms (lihat metadata dataset).
