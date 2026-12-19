# Popo · Gerak kucing CC0 (retarget quadruped)

[Buka viewer 3D di browser](index.html) · [Popo_Hewan_CC0.blend](Popo_Hewan_CC0.blend) berisi **14 Action gerak alami kucing empat kaki**: 10 klip retarget CC0 + 4 latihan asli `gerak-kucing` (`AN_Popo_wake`, `AN_Popo_stretch`, `AN_Popo_wash`, `AN_Popo_pounce`).

## Sumber & lisensi

- Sumber: [Vuena · free-low-poly-animals-cc0](https://github.com/Vuena/free-low-poly-animals-cc0) — kucing mainan 19-tulang, 12 klip in-place 30 fps.
- Salinan lokal: `blender/library/motion-library/animals_cc0/` (GLB, FBX, tekstur, `LICENSE` CC0 1.0).
- **CC0 1.0 (public domain)**: bebas dipakai komersial/non-komersial tanpa atribusi. File output .blend/manifest ikut CC0.

## Action yang dihasilkan

| Action | Sumber | Frame | Durasi | Catatan |
| --- | --- | --- | --- | --- |
| `AN_Popo_walk` | walk | 1–20 | 0,79 s | siklus jalan 4 kaki, loop mulus |
| `AN_Popo_run` | run | 1–14 | 0,54 s | gallop cepat |
| `AN_Popo_idle` | idle | 1–49 | 2,00 s | berdiri santai bernapas |
| `AN_Popo_idle_alt` | idle_alt | 1–59 | 2,42 s | variasi idle |
| `AN_Popo_sit` | sit | 1–49 | 2,00 s | duduk, pinggul turun, dada naik |
| `AN_Popo_eat` | eat | 1–73 | 3,00 s | makan dari lantai, rahang membuka |
| `AN_Popo_sleep` | sleep | 1–73 | 3,00 s | menggumpal, mata terpejam, kepala terangkat |
| `AN_Popo_jump` | jump | 1–33 | 1,33 s | melompat tinggi |
| `AN_Popo_attack` | attack | 1–30 | 1,25 s | teraman ke depan |
| `AN_Popo_call` | call | 1–39 | 1,63 s | mendongak mengiau, mulut terbuka |

Detail metrik per klip: [manifest.json](manifest.json).

## Cara retarget bekerja

Skrip [retarget_animal_cc0.py](retarget_animal_cc0.py) (mengikuti pola `characters/pobo/mixamo/retarget_mixamo.py`):

1. Membuka `packs/gerak-kucing/Popo_Kucing.blend`, lalu meng-import `animal_cat.glb` ke scene sementara.
2. Pose acuan Popo = akhir `AN_Popo_stretch` (berdiri atas empat telapak), dibangun ulang deterministik dari nilai koreografi.
3. Acuan sumber = pose berdiri netral kucing (klip `idle` frame 0) — sehingga klip yang mulai sudah duduk/tidur tetap memindahkan posturnya.
4. Delta rotasi dunia per tulang sumber dipetakan ke `Hips` (posisi+orientasi), `Spine`, `Chest`, `Head`, `Ear.L/R`, `Tail.01–04` dengan bobot di `SRC_WEIGHTS`.
5. Telapak ditempatkan lewat pengendali IK rig sendiri: telapak depan → `IK_Hand.L/R` (rotasi telapak tetap datar), telapak belakang → `IK_Foot.L/R`, dengan skala `K_HIND = 3.62` dan `K_FRONT = 4.03` (rasio panjang kaki terukur), dijepit agar tidak tembus lantai.
6. Rahang sumber → prop `Head["Jaw Open"]`; wajah dinetralkan (kelopak & alis), `sleep` memakai mata terpejam; hidung dijaga di atas lantai (`NOSE_MIN`); penurunan pinggul diperdalam (`HIPS_DROP_GAIN`); pengecualian per klip di `CLIP_TUNING`.
7. Interpolasi BEZIER `AUTO_CLAMPED` seperti pipeline `build_physical.py`, tiap Action diberi `use_fake_user`, lalu disimpan sebagai `Popo_Hewan_CC0.blend` + `manifest.json`.

## Membuat ulang

Dari root repositori:

```powershell
$bl = 'C:/Program Files/Blender Foundation/Blender 5.3/blender.exe'
& $bl -b --factory-startup --disable-autoexec --python-exit-code 1 `
  blender/packs/gerak-kucing/Popo_Kucing.blend `
  -P blender/characters/popo/hewan-cc0/retarget_animal_cc0.py
# lalu ekspor GLB untuk viewer:
& $bl -b --factory-startup --disable-autoexec `
  blender/characters/popo/hewan-cc0/Popo_Hewan_CC0.blend `
  -P blender/characters/popo/hewan-cc0/export_viewer_glb.py -- `
  blender/characters/popo/hewan-cc0/popo_hewan_cc0.glb
```

Pilih subset klip dengan menambahkan nama sumber setelah `--` (mis. `-- walk run jump`). File input tidak pernah diubah.

## Ekspor FBX library (untuk dipasang ke karakter lain)

`export_pack_fbx.py` mengemas 32 Action menjadi satu FBX skeleton murni — format sama dengan
`shared/animations/halo_animations_all.fbx` (1 track NLA per Action, bake step 2, armature-only):

```powershell
& $bl -b --factory-startup --disable-autoexec `
  blender/characters/popo/hewan-cc0/Popo_Hewan_CC0.blend `
  -P blender/characters/popo/hewan-cc0/export_pack_fbx.py
# -> blender/characters/popo/hewan-cc0/Popo_Hewan_CC0.fbx (32 klip, ~6,4 MB)
```

Daftar klip dibaca dari `gallery.json` (semua 32, termasuk 4 latihan asli). Hasil roundtrip sudah
diverifikasi: import ulang FBX memberi 1 armature + 32 action.

### Integrasi ke pipeline unified (`build_unified_assets.py`)

Supaya 32 klip ikut masuk `halo_animations_all.fbx` dan di-propagate ke 10 kucing Halo lain, tambahkan
langkah ke-6 di `build_halo_master_and_bundles()` (sejajar langkah M2M/Mixamo yang sudah ada):

```python
# 6. 32 gerak hewan-cc0 Popo (kucing CC0 + rubah + kaiju/naga) dari pack hewan-cc0
hewan_pack = BLENDER_ROOT / "characters" / "popo" / "hewan-cc0" / "Popo_Hewan_CC0.blend"
for aname, item in _append_actions(hewan_pack, lambda n: n.startswith("AN_Popo_")).items():
    actions_276[aname] = item
```

lalu sesuaikan angka assert `actions_276` (276 → 308). Pola `_append_actions` sama persis dengan yang
dipakai untuk menyerap 30 klip `AN_Mixamo_*` dari `Pobo_Mixamo_Pack.blend`, jadi propagasi ke
`Belang.blend`, `Ido.blend`, dst. otomatis lewat blok "Propagate all actions" yang sudah ada.

## Viewer 3D

`index.html` memakai viewer yang sama dengan `characters/*/mixamo/` (`shared/animations/mixamo/viewer.js`): Three.js memutar `popo_hewan_cc0.glb` langsung di browser — tanpa MP4, semua klip di-bake ke GLB. Jalankan server dev (`cd rig-gambar && npm run dev`) lalu buka `/blender/characters/popo/hewan-cc0/index.html`. Katalog klip ada di `gallery.json`.

## Catatan

- Semua Action berdiri sendiri di kanal `ARM_Popo` (0 constraint eksternal) dan bisa di-strip ke NLA atau di-copy ke `.blend` lain seperti pustaka `gerak-kucing`.
- `hit` dan `death` dari sumber sengaja tidak diretarget (tidak sesuai panggung anak Puppet Studio).
- Klip sumber in-place (tanpa root motion); `Root` Popo tidak disentuh.
