# Pobo × Mixamo

Retarget animasi dari dataset
[`tanish434/Mixamo-Animations-Characters`](https://huggingface.co/datasets/tanish434/Mixamo-Animations-Characters)
(skeleton Mixamo 65 tulang `mixamorig:*`) ke karakter **Pobo** (`ARM_Pobo`, rig 54 tulang).

Sekarang ada **30 klip** Mixamo yang sudah di-retarget menjadi 30 Action terpisah di dalam satu file pack.
File produksi `../Pobo.blend` **tidak diubah**; 71 Action asli Popo + NLA track `Gerak Popo` tetap utuh.

**Galeri preview online:** https://studio.bbliong.io/blender/characters/pobo/mixamo/index.html
**Galeri semua karakter:** https://studio.bbliong.io/shared/animations/mixamo/ (11 kucing Halo + Naoki)

## Isi folder

| File | Keterangan |
|---|---|
| `Pobo_Mixamo_Pack.blend` | **Paket utama.** Pobo + 30 Action `AN_Mixamo_*` (plus 71 Action Popo asli). Aktif default: `AN_Mixamo_ChickenDance`, frame 1–115. |
| `Pobo_Mixamo_Pack_manifest.json` | Metadata hasil bake: nama action, jumlah frame, durasi, drift/root-motion, rasio capaian kaki. |
| `index.html` | **Galeri preview interaktif 30 klip** (viewer 3D Three.js, filter kategori, pencarian, pemutar dengan seek/speed/loop). Kini berupa shell ringan; engine CSS+JS-nya bersama di `shared/animations/mixamo/viewer.js` dan dipakai juga oleh 10 karakter Halo lain (hub: `shared/animations/mixamo/index.html`). |
| `gallery.json` | Data 30 klip untuk galeri (judul, kategori, deskripsi, frame, durasi, status in-place, tautan FBX sumber). |
| `pobo_mixamo.glb` | **Pobo versi showcase + 30 animasi ter-bake** untuk viewer web. Diekspor memakai aturan yang sama dengan `shared/characters/pobo/pobo_showcase.glb`: 88 node / 28 mesh / 14 material identik (tekstur `Body`/`Pobo_Eye`/`eye_outline` byte-identik), ditambah 30 Action `AN_Mixamo_*`. Material di GLB tetap Emission asli Pobo; viewer menampilkannya unlit + outline mask `Body_Outline.png` gaya showcase. |
| `export_viewer_glb.py` | Skrip ekspor GLB viewer (mengikuti `blender/tools/halo_cats/export_showcase_assets.py`: bake COMBXYZ, UV1 mata, SUBSURF `SM_Kepala`/`SM_Hidung`, tanpa objek `hide_render`/`SM_TanganKontur`/`SM_Bayangan`/`SM_Kontak`, kurva→mesh, skala root dinormalisasi) sambil mempertahankan 30 Action Mixamo. Tidak pernah menyimpan file `.blend`. |
| `retarget_mixamo.py` | Skrip retarget (bisa untuk 1 klip atau banyak klip sekaligus menjadi satu pack). |
| `source` (pindah) | 30 klip FBX sumber kini dipakai bersama di `shared/animations/mixamo/source/` (±15 MB) — dipakai juga oleh galeri 10 karakter Halo lain. |
| `Pobo_Mixamo_ChickenDance.blend`, `Pobo_Mixamo_Walk.blend` | Versi lama (1 klip per file); tetap dipertahankan. `Walk` di sini sudah versi in-place. |
| `preview_chicken_dance.mp4` / `.gif` | Preview lama Chicken Dance 480×480 @24 fps. |

> Preview interaktif: buka `index.html` (butuh WebGL + Three.js vendor di `/vendor/three/`, sudah tersedia di server studio).
> Viewer langsung tampil begitu model selesai dimuat; thumbnail kartu dibuat progresif di latar belakang (saat kartu terlihat / dipilih), jadi tidak ada lagi layar “memuat” yang menunggu semua 30 thumbnail.
> Jangan buka `index.html` langsung dari disk (`file://`); browser memblokir modul & model. Gunakan URL online di atas atau server lokal.

## 30 klip di dalam pack

| Kategori | Klip sumber | Action | Frame @24fps | Durasi | Catatan |
|---|---|---|---|---:|---|
| Dance | `Chicken_Dance` | `AN_Mixamo_ChickenDance` | 115 | 4,75 dtk | |
| Dance | `Macarena_Dance` | `AN_Mixamo_MacarenaDance` | 199 | 8,25 dtk | |
| Dance | `Ymca_Dance` | `AN_Mixamo_YmcaDance` | 109 | 4,50 dtk | |
| Dance | `Gangnam_Style` | `AN_Mixamo_GangnamStyle` | 298 | 12,38 dtk | |
| Dance | `Silly_Dancing` | `AN_Mixamo_SillyDancing` | 93 | 3,83 dtk | Cabbage Patch |
| Dance | `Silly_Dancing_2` | `AN_Mixamo_SillyDancing2` | 131 | 5,42 dtk | The Twist |
| Dance | `Hip_Hop_Dancing_10` | `AN_Mixamo_HipHopDancing10` | 115 | 4,75 dtk | Running Man |
| Dance | `Salsa_Dancing_10` | `AN_Mixamo_SalsaDancing10` | 55 | 2,25 dtk | |
| Dance | `Rumba_Dancing` | `AN_Mixamo_RumbaDancing` | 58 | 2,38 dtk | |
| Dance | `Jazz_Dancing_3` | `AN_Mixamo_JazzDancing3` | 50 | 2,04 dtk | Square Dancing |
| Lokomosi | `Walk` | `AN_Mixamo_Walk` | 25 | 1,00 dtk | in-place (drift 1,06) |
| Lokomosi | `Walking_13` | `AN_Mixamo_Walking13` | 26 | 1,04 dtk | in-place (drift 1,09); swagger |
| Lokomosi | `Catwalk_Walking` | `AN_Mixamo_CatwalkWalking` | 29 | 1,17 dtk | in-place (drift 0,78) |
| Lokomosi | `Fast_Run` | `AN_Mixamo_FastRun` | 14 | 0,54 dtk | in-place (drift 1,91) |
| Lokomosi | `Jogging` | `AN_Mixamo_Jogging` | 63 | 2,58 dtk | in-place (drift 3,21) |
| Lokomosi | `Moonwalk` | `AN_Mixamo_Moonwalk` | 26 | 1,04 dtk | in-place (drift 0,64) |
| Lokomosi | `Zombie_Run` | `AN_Mixamo_ZombieRun` | 20 | 0,79 dtk | in-place (drift 1,57) |
| Aksi & Gestur | `Jumping_Jacks` | `AN_Mixamo_JumpingJacks` | 27 | 1,08 dtk | |
| Aksi & Gestur | `Kicking_6` | `AN_Mixamo_Kicking6` | 37 | 1,50 dtk | Roundhouse kick |
| Aksi & Gestur | `Boxing_10` | `AN_Mixamo_Boxing10` | 49 | 2,00 dtk | Lead hand hook |
| Aksi & Gestur | `Waving_2` | `AN_Mixamo_Waving2` | 77 | 3,17 dtk | Dua tangan |
| Aksi & Gestur | `Blow_A_Kiss` | `AN_Mixamo_BlowAKiss` | 111 | 4,58 dtk | |
| Aksi & Gestur | `Salute` | `AN_Mixamo_Salute` | 69 | 2,83 dtk | |
| Aksi & Gestur | `Shrugging` | `AN_Mixamo_Shrugging` | 49 | 2,00 dtk | |
| Aksi & Gestur | `Clapping` | `AN_Mixamo_Clapping` | 29 | 1,17 dtk | |
| Aksi & Gestur | `Pointing_Gesture` | `AN_Mixamo_PointingGesture` | 48 | 1,96 dtk | |
| Aksi & Gestur | `Annoyed_Head_Shake` | `AN_Mixamo_AnnoyedHeadShake` | 63 | 2,58 dtk | |
| Aksi & Gestur | `Cheering_2` | `AN_Mixamo_Cheering2` | 47 | 1,92 dtk | |
| Idle | `Victory_Idle_2` | `AN_Mixamo_VictoryIdle2` | 41 | 1,67 dtk | |
| Idle | `Idle_16` | `AN_Mixamo_Idle16` | 48 | 1,96 dtk | |

Semua action memiliki `fake user` sehingga tidak terhapus saat file disimpan/dibuka ulang.

## Cara memakai / mengganti animasi

1. Buka `Pobo_Mixamo_Pack.blend` di Blender 5.3.
2. Klik `ARM_Pobo`, buka **Dope Sheet → Action Editor**, pilih Action `AN_Mixamo_...` yang diinginkan.
3. Sesuaikan **Frame End** timeline dengan panjang action (lihat tabel; mis. Gangnam Style 1–298, Walk 1–25).
   Blender tidak otomatis mengubah Frame End saat ganti Action; ini normal.
4. NLA track `Gerak Popo` (71 strip) tetap ada. Action aktif di atasnya yang menimpa pose.
   Untuk kembali ke paket asli: kosongkan Action aktif lalu mute/unmute track sesuai kebutuhan.

Atau lewat Python console / skrip Blender:

```python
import bpy
arm = bpy.data.objects['ARM_Pobo']
act = bpy.data.actions['AN_Mixamo_GangnamStyle']
arm.animation_data.action = act
if arm.animation_data.action_slot is None:
    arm.animation_data.action_slot = act.slots[0]
bpy.context.scene.frame_start = 1
bpy.context.scene.frame_end = int(round(act.frame_range[1]))
```

## Menambah klip Mixamo lain

1. Unduh klip FBX dari dataset (folder `animation_motion/`), mis. ke folder shared:
   ```sh
   curl -L -o shared/animations/mixamo/source/NamaKlip.fbx \
     "https://huggingface.co/datasets/tanish434/Mixamo-Animations-Characters/resolve/main/animation_motion/NamaKlip.fbx"
   ```
2. **Mode pack** (banyak klip → banyak Action dalam satu `.blend` baru):
   ```sh
   /home/bbliong/tools/blender-5.3.0-linux-x64/blender -b \
     blender/characters/pobo/Pobo.blend \
     --python blender/characters/pobo/mixamo/retarget_mixamo.py -- \
     --pack blender/characters/pobo/mixamo/Pobo_Mixamo_Pack_Baru.blend 0.66 \
     blender/characters/pobo/mixamo/source/*.fbx
   ```
   Argumen `0.66` adalah faktor skala translasi: 1 meter Mixamo → 0.66 unit lokal armature Pobo.
   Perbesar jika langkah/ayunan terasa terlalu kecil, perkecil jika terlalu lebar.
3. **Mode satu klip**:
   ```sh
   /home/bbliong/tools/blender-5.3.0-linux-x64/blender -b \
     blender/characters/pobo/Pobo.blend \
     --python blender/characters/pobo/mixamo/retarget_mixamo.py -- \
     blender/characters/pobo/mixamo/source/NamaKlip.fbx \
     blender/characters/pobo/mixamo/Pobo_Mixamo_NamaKlip.blend \
     AN_Mixamo_NamaKlip 0.66
   ```

Nama action di mode pack diambil otomatis dari nama file (`AN_Mixamo_` + CamelCase), dengan dua nama lama dipertahankan
(`Chicken_Dance` → `AN_Mixamo_ChickenDance`, `Walk` → `AN_Mixamo_Walk`).

## Cara kerja singkat

- **Resampling**: FBX Mixamo (30 fps) dipetakan ke timeline Pobo 24 fps. Durasi dihitung dari `(frame_end - frame_start) / 30`,
  jumlah frame target = `round(durasi × 24) + 1`; pose sumber disampel dengan interpolasi subframe di scene terpisah.
- **FK (Hips, Spine, Chest, Head, lengan, tangan, jari)**: delta rotasi dunia tiap tulang sumber dari rest-pose-nya diterapkan ke
  orientasi referensi T-pose Pobo (koreksi shortest-arc per tulang), lalu dikonversi ke rotasi lokal. Jari manis Mixamo tidak punya
  padanan di Pobo.
- **Kaki (IK)**: target `IK_Foot.L/R` mengikuti posisi pergelangan kaki sumber (delta dari rest × skala `K`), dengan lantai
  dikunci minimal setinggi pergelangan rest (`z ≥ 0.21`) dan capaian kaki dibatasi 98,5% panjang tungkai. `Pole_Knee.L/R` diletakkan
  0,675 unit di depan titik tengah paha–pergelangan mengikuti arah hadap Hips. Solver IK asli rig Pobo dipakai apa adanya.
- **Hips**: translasi delta Hips sumber × `K` + rotasi delta.
- **Root motion → in-place**: jika perpindahan horizontal netto Hips (setelah × `K`) lebih dari `0.25` unit lokal armature,
  skrip mengurangi drift linear tersebut dari target Hips dan kedua target kaki. Semua klip lokomosi di pack menjadi in-place;
  ubah `DRIFT_THRESHOLD` di skrip (mis. `999` untuk mempertahankan root motion) bila ingin perilaku lain.
- **Tulang tanpa padanan sumber** (ekor `Tail.01–04`, telinga, `Gaze`, `Brow`, `Ear`, `EarTip`) di-key diam di rest pose.
- Setelah bake, objek & action FBX sumber dihapus dari memori; skrip menyimpan salinan baru dan tidak menyentuh `Pobo.blend`.

## Catatan & batasan

- Dataset total ±18,6 GB (2.317 klip gerak di `animation_motion/` ±1,37 GB + 114 karakter). Di sini baru 30 klip yang diunduh & di-retarget;
  klip lain bisa ditambah dengan skrip yang sama.
- Retarget ini generik (berbasis delta rotasi + IK target), belum disetel manual per klip. Proporsi chibi Pobo (kepala besar, tungkai pendek,
  ekor besar) membuat gerakan kaki/lengan ekstrem bisa terlihat berbeda dari aslinya (mis. tendangan tinggi, lompatan).
- Ekspresi wajah, ekor, telinga, gaze/brow, dan properti/partner belum dianimasikan oleh paket Mixamo ini. Morph target (viseme/ekspresi) tetap ikut diekspor di `pobo_mixamo.glb` (`export_morph=True`, sama seperti `pobo_showcase.glb`) — hanya saja tidak ada trek yang menggerakkannya.
- `pobo_mixamo.glb` lama sempat diekspor dengan pipeline naif (tanpa subsurf kepala/hidung, masih membawa mesh `hide_render` seperti Rumbai/Pipi/Bintik/Lipatan bahu dan shell `SM_TanganKontur`). Mulai versi `?v=2`, GLB diekspor dengan `export_viewer_glb.py` sehingga modelnya identik dengan `pobo_showcase.glb`; viewer juga memakai lensa tele 18° + outline composite (mask ID + depth) gaya showcase, bukan dilasi alpha.
- Durasi klip di GLB bisa lebih panjang 1 frame (1/24 dtk) dari tabel karena pembulatan sampling eksportir glTF.
- Animasi & karakter Mixamo terikat lisensi Adobe Mixamo Terms (lihat metadata dataset).
