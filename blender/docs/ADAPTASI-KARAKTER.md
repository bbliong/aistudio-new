# Audit Kompatibilitas Rig & Adaptasi Pustaka Gerak Popo (Tahap 3)

Dokumen ini mencatat hasil audit faktual Blender 5.3.0 terhadap seluruh **16 karakter** di `characters/` (di luar referensi `bluey/` dan `bingo/` yang dikecualikan dan tidak disentuh) terhadap rig standar Popo (`ARM_Popo`, 38 tulang pada `characters/popo/bluey-motion/Popo_Bluey_Expressive.blend` & rig bicara `characters/popo/bicara/Popo_Bicara.blend`), serta status adaptasi pustaka gerak Popo (**71 Action** dari 7 paket + **20 shape key bicara/viseme**).

---

## 1. Spesifikasi Acuan Rig Popo

| Komponen Acuan | Sumber | Spesifikasi Terukur |
| --- | --- | --- |
| **Armature & Tulang** | `characters/popo/bluey-motion/Popo_Bluey_Expressive.blend` | `ARM_Popo`, **38 tulang** (`Root`, `Hips`, `Spine`, `Chest`, `Head`, `Gaze`, `Brow.L/R`, `Ear.L/R`, `EarTip.L/R`, `Tail.01..04`, `Shoulder/UpperArm/Forearm/Hand.L/R`, `IK_Hand.L/R`, `Pole_Elbow.L/R`, `Thigh/Shin/Foot.L/R`, `IK_Foot.L/R`, `Pole_Knee.L/R`) |
| **Skala & Proporsi** | `Popo • Skala` | `scale = (0.70, 0.70, 0.70)`, tinggi rest-pose mesh `z = [-0.0019, 2.1801]` |
| **IK & Constraint** | `ARM_Popo` | `Forearm.L/R` (`IK` → `IK_Hand.L/R` + properti `IK`), `Hand.L/R` (`COPY_ROTATION` → `IK_Hand.L/R`), `Shin.L/R` (`IK` → `IK_Foot.L/R`), `Foot.L/R` (`COPY_ROTATION` → `IK_Foot.L/R`), `Gaze` & `Brow.L/R` (`LIMIT_LOCATION`) |
| **Kontrol Wajah & Mata** | `Head`, `SM_Mata.L/R` | 10 properti `Head`: `Blink.L/R`, `Jaw Open`, `Kelopak Atas.L/R`, `Kelopak Bawah.L/R`, `Kelopak Senyum`, `Squint Bawah.L/R`; shader kelopak `BingoLid_*` + shape keys `Basis`, `Squint`, `Lid`, `Blink` |
| **Kontrol Jari Tangan** | `Hand.L/R`, `SM_Lengan.L/R` | Mesh 4 jari `691` verteks, 5 shape keys (`Santai`, `Kepal`, `Buka`, `Tunjuk`, `Genggam`) didorong oleh 4 properti `Hand.L/R` |
| **Rig Bicara / Viseme** | `characters/popo/bicara/Popo_Bicara.blend` | Mesh `SM_Rongga mulut` terproyeksi (`ray_cast`) ke `SM_Kepala` (`z ≈ 1.86`), **21 shape keys** (`Basis`, `Jaw Mid`, `Jaw Open`, 10 viseme `Mouth A/I/U/E/O/MBP/FV/SZ/L/TD`, 8 ekspresi `Smile/Grin/Laugh/Frown/Quiver/Snarl/Smirk.L/R`) + properti `Head["Mulut Manual"]` |
| **Pustaka Gerak (71 Action)** | 7 paket `characters/popo/` | `studi-gerak` (8), `gerak-fisik` (6 = 10 latihan + `AN_Popo_feline`), `gerak-kucing` (4), `gerak-lari` (18), `gerak-benda` (13), `gerak-interaksi` (14), `gerak-akting` (8) → **71 Action** (`71/71` katalog `latihan.json` + 5 gerak alami kucing). Semua 71 Action 100% self-contained di kanal `ARM_Popo` (0 constraint eksternal). |

---

## 2. Tabel Audit 16 Karakter

> **Catatan eksklusi:** `references/characters/bluey/` dan `references/characters/bingo/` adalah referensi eksternal dan tidak diaudit maupun disentuh.

| # | Karakter | Jenis Aset & Sumber Diaudit | Armature & Tulang | Selisih Tulang vs `ARM_Popo` | Rest-Pose Max Δ Lokal | Skala (`• Skala`) & Rentang Z Rest | Kontrol Wajah / Tangan / Viseme di Sumber | Status Kompatibilitas | Alasan Terbukti |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | **`bambang`** | Halo `.blend` (`halo/` & `halo-mata-hitam/Bambang_Halo.blend`) | `ARM_Bambang` (38) | `0` hilang, `0` ekstra | `0.0000` | `1.18` · `[-0.0031, 3.6750]` | `halo/`: 10 properti `Head` + `BingoLid_*`; `halo-mata-hitam/`: mata hitam terbaru (3 properti `Head`); `SM_Lengan` 512v (belum 4 jari); `SM_Rongga mulut` siap raycast (`z=1.820–1.879`) | ✅ **KOMPATIBEL PENUH** | 38/38 tulang, constraint IK, & posisi rest-pose lokal identik `ARM_Popo`. Skala `1.18` berada pada induk `Bambang • Skala`, sehingga seluruh 71 Action Popo & viseme terpasang bersih; upgrade kelopak `BingoLid_*`, tangan 4 jari, & 20 shape key bicara dipasang di salinan `gerak-popo/`. |
| 2 | **`belang`** | Halo `.blend` (`halo/` & `halo-mata-hitam/Belang_Halo.blend`) | `ARM_Belang` (38) | `0` hilang, `0` ekstra | `0.0000` | `0.98` · `[-0.0026, 3.0521]` | Sama seperti Bambang (`halo/` 10 properti + `BingoLid_*`; `halo-mata-hitam/` mata hitam terbaru; `SM_Rongga mulut` siap raycast) | ✅ **KOMPATIBEL PENUH** | 38/38 tulang, constraint IK, & posisi rest-pose lokal identik `ARM_Popo`. Skala `0.98` di induk `Belang • Skala` menjaga kontak lantai & IK otomatis. |
| 3 | **`bobol`** | Halo `.blend` (`halo/` & `halo-mata-hitam/Bobol_Halo.blend`) | `ARM_Bobol` (38) | `0` hilang, `0` ekstra | `0.0000` | `0.72` · `[-0.0019, 2.2424]` | Sama seperti Bambang (`halo/` 10 properti + `BingoLid_*`; `halo-mata-hitam/` mata hitam terbaru; `SM_Rongga mulut` siap raycast) | ✅ **KOMPATIBEL PENUH** | 38/38 tulang, constraint IK, & rest-pose lokal identik `ARM_Popo`. Skala `0.72` di `Bobol • Skala` menjaga kontak lantai & IK otomatis. |
| 4 | **`cupi`** | Halo `.blend` (`halo/Cupi_Halo.blend` — heterokromia, tidak ada `halo-mata-hitam/`) | `ARM_Cupi` (38) | `0` hilang, `0` ekstra | `0.0000` | `0.96` · `[-0.0025, 2.9898]` | `halo/`: 10 properti `Head` + `BingoLid_*` (mempertahankan Color Ramp heterokromia); `SM_Lengan` 512v; `SM_Rongga mulut` siap raycast (`ray(1.86)=True`) | ✅ **KOMPATIBEL PENUH** | 38/38 tulang, constraint IK, & rest-pose lokal identik `ARM_Popo`. Sumber `halo/Cupi_Halo.blend` dipakai langsung agar mata heterokromia kiri/kanan utuh. |
| 5 | **`ido`** | Halo `.blend` (`halo/` & `halo-mata-hitam/Ido_Halo.blend`) | `ARM_Ido` (38) | `0` hilang, `0` ekstra | `0.0000` | `0.70` · `[-0.0019, 2.0561]` (`halo-mata-hitam`) / `2.1801` (`halo`) | `halo-mata-hitam/`: kepala kembar tiga & mata hitam terbaru (`ray(1.86)=True`, `ray(1.68)=True`); `SM_Lengan` 512v | ✅ **KOMPATIBEL PENUH** | 38/38 tulang, constraint IK, & rest-pose lokal identik `ARM_Popo`. Skala `0.70` identik Popo. |
| 6 | **`ireng`** | Halo `.blend` (`halo/` & `halo-mata-hitam/Ireng_Halo.blend`) | `ARM_Ireng` (38) | `0` hilang, `0` ekstra | `0.0000` | `1.00` · `[-0.0026, 3.1144]` | Sama seperti Bambang (`halo/` 10 properti + `BingoLid_*`; `halo-mata-hitam/` mata hitam terbaru; `SM_Rongga mulut` siap raycast) | ✅ **KOMPATIBEL PENUH** | 38/38 tulang, constraint IK, & rest-pose lokal identik `ARM_Popo`. Skala `1.00` di `Ireng • Skala` menjaga kontak lantai & IK otomatis. |
| 7 | **`pobi`** | Halo `.blend` (`halo/` & `halo-mata-hitam/Pobi_Halo.blend`) | `ARM_Pobi` (38) | `0` hilang, `0` ekstra | `0.0000` | `0.70` · `[-0.0019, 2.0561]` (`halo-mata-hitam`) / `2.1801` (`halo`) | `halo-mata-hitam/`: kepala kembar tiga & mata hitam terbaru (`ray(1.86)=True`, `ray(1.68)=True`); `SM_Lengan` 512v | ✅ **KOMPATIBEL PENUH** | 38/38 tulang, constraint IK, & rest-pose lokal identik `ARM_Popo`. Skala `0.70` identik Popo. |
| 8 | **`pobo`** | Halo `.blend` (`halo/` & `halo-mata-hitam/Pobo_Halo.blend`) | `ARM_Pobo` (38) | `0` hilang, `0` ekstra | `0.0000` | `0.70` · `[-0.0019, 2.0561]` (`halo-mata-hitam`) / `2.1801` (`halo`) | `halo-mata-hitam/`: kepala kembar tiga & mata hitam terbaru (`ray(1.86)=True`, `ray(1.68)=True`); `SM_Lengan` 512v | ✅ **KOMPATIBEL PENUH** | 38/38 tulang, constraint IK, & rest-pose lokal identik `ARM_Popo`. Skala `0.70` identik Popo. |
| 9 | **`poncat`** | Halo `.blend` (`halo/` & `halo-mata-hitam/Poncat_Halo.blend`) | `ARM_Poncat` (38) | `0` hilang, `0` ekstra | `0.0000` | `0.70` · `[-0.0019, 2.1801]` | Sama seperti Bambang (`halo/` 10 properti + `BingoLid_*`; `halo-mata-hitam/` mata hitam terbaru; `SM_Rongga mulut` siap raycast) | ✅ **KOMPATIBEL PENUH** | 38/38 tulang, constraint IK, & rest-pose lokal identik `ARM_Popo`. Skala `0.70` identik Popo. |
| 10 | **`pontu`** | Halo `.blend` (`halo/` & `halo-mata-hitam/Pontu_Halo.blend`) | `ARM_Pontu` (38) | `0` hilang, `0` ekstra | `0.0000` | `0.70` · `[-0.0019, 2.1801]` | Sama seperti Bambang (`halo/` 10 properti + `BingoLid_*`; `halo-mata-hitam/` mata hitam terbaru; `SM_Rongga mulut` siap raycast) | ✅ **KOMPATIBEL PENUH** | 38/38 tulang, constraint IK, & rest-pose lokal identik `ARM_Popo`. Skala `0.70` identik Popo. |
| 11 | **`naoki`** | Rig manusia `.blend` (`halo/Naoki_Halo.blend`, `halo/Naoki_Rig.blend`, `v2/Naoki_Halo.blend`, `v2/Naoki_Rig.blend`) | `ARM_Naoki` (31) | **Hilang 8:** `Ear.L`, `Ear.R`, `EarTip.L`, `EarTip.R`, `Tail.01`, `Tail.02`, `Tail.03`, `Tail.04`<br>**Ekstra 1:** `Neck` | `0.2579` (`halo/`)<br>`0.3070` (`v2/`) | `0.68` · `[-0.0024, 2.0970]` (`halo/`) / `[0.0000, 2.0786]` (`v2/`) | **Tidak ada** `SM_Kepala`, `SM_Rongga mulut`, `SM_Mata.L/R`, `SM_Lengan.L/R`. Mesh wajah terpisah (`Kepala`/`Naoki • kepala dan telinga`, `Mata.L/R`, `Kelopak.L/R`, `Mulut • senyum dan tawa`). `Head` hanya punya `Blink.L/R`, `Jaw Open` (+`Tatapan tajam` di v2); **hilang 7 properti kelopak** & **4 properti jari**. | ❌ **TIDAK KOMPATIBEL LANGSUNG** | Rig anatomi manusia dengan 8 tulang kucing hilang, 1 tulang ekstra `Neck`, posisi rest-pose & panjang segmen berbeda besar (`Hips Δz = -0.066` s.d. `-0.227`, `IK_Foot.L Δz = -0.0455` s.d. `-0.119`, `IK_Hand.L Δ = (+0.2035/+0.2595, +0.1285/+0.3070, +0.109/-0.031)`, sudut A-pose lengan lebih lebar), serta topologi wajah/mulut berbeda total. Uji empiris `AN_Popo_leap` membuktikan 8 kanal tulang hilang dan `Foot.z` turun ke `0.1118` (`halo`) / `0.0619` (`v2`). Sesuai aturan `character-creation/SKILL.md`, Naoki memakai jalur terpisah (`tools/naoki_v2/` & retarget FK world-space `build_naoki_2d.py`), tidak boleh dipaksa menerima Action IK & viseme kucing. |
| 12 | **`babi`** *(Landak)* | Sprite-only 2D (`character.json`, 5 PNG di `sprites/`) | Tidak ada | Tidak ada `.blend` / armature | — | — | Sprite 2D (tanpa mesh/rig 3D) | ❌ **TIDAK KOMPATIBEL** | Tidak memiliki model/rig 3D Blender (`.blend`), hanya aset sprite 2D untuk `engine/rig.js`. |
| 13 | **`cimpuis`** *(Sugar Glider Abu-Abu)* | Sprite-only 2D (`character.json`, 6 PNG di `sprites/`) | Tidak ada | Tidak ada `.blend` / armature | — | — | Sprite 2D (tanpa mesh/rig 3D) | ❌ **TIDAK KOMPATIBEL** | Tidak memiliki model/rig 3D Blender (`.blend`), hanya aset sprite 2D untuk `engine/rig.js`. |
| 14 | **`gemas`** *(Mazz)* | Sprite-only 2D (`character.json`, 2 PNG di `sprites/`) | Tidak ada | Tidak ada `.blend` / armature | — | — | Sprite 2D (tanpa mesh/rig 3D) | ❌ **TIDAK KOMPATIBEL** | Tidak memiliki model/rig 3D Blender (`.blend`), hanya aset sprite 2D untuk `engine/rig.js`. |
| 15 | **`kukka`** *(Kukka)* | Sprite-only 2D (`character.json`, 2 PNG di `sprites/`) | Tidak ada | Tidak ada `.blend` / armature | — | — | Sprite 2D (tanpa mesh/rig 3D) | ❌ **TIDAK KOMPATIBEL** | Tidak memiliki model/rig 3D Blender (`.blend`), hanya aset sprite 2D untuk `engine/rig.js`. |
| 16 | **`maung`** *(Maung)* | Sprite-only 2D (`character.json`, 6 PNG di `sprites/`) | Tidak ada | Tidak ada `.blend` / armature | — | — | Sprite 2D (tanpa mesh/rig 3D) | ❌ **TIDAK KOMPATIBEL** | Tidak memiliki model/rig 3D Blender (`.blend`), hanya aset sprite 2D untuk `engine/rig.js`. |

---

## 3. Ringkasan Audit & Strategi Adaptasi

- **Kompatibel Penuh (10 karakter):** `bambang`, `belang`, `bobol`, `cupi`, `ido`, `ireng`, `pobi`, `pobo`, `poncat`, `pontu`.
- **Tidak Kompatibel Langsung — Rig Manusia Terpisah (1 karakter):** `naoki` (membutuhkan jalur retarget FK world-space + rig viseme manusia terpisah di `tools/naoki_v2/`).
- **Tidak Kompatibel — Sprite-Only 2D Tanpa `.blend` (5 karakter):** `babi`, `cimpuis`, `gemas`, `kukka`, `maung`.
- **Referensi Dikecualikan (2 karakter):** `bluey`, `bingo`.

### Pemilihan Sumber & Peningkatan pada Salinan `characters/<nama>/gerak-popo/`
1. **Sumber tidak diubah:** File sumber `characters/<nama>/halo/<Nama>_Halo.blend` dan `characters/<nama>/halo-mata-hitam/<Nama>_Halo.blend` **tidak dimodifikasi sama sekali**.
2. **Acuan desain terbaru:** Untuk 9 kucing selain Cupi, salinan mengambil `halo-mata-hitam/<Nama>_Halo.blend` (mata putih + pupil hitam terbaru serta kepala kembar tiga `ido`/`pobi`/`pobo`, seragam dengan `build_all_expressive.py` dan `build_physical.py`); khusus `cupi`, mengambil `halo/Cupi_Halo.blend` agar heterokromia tetap utuh.
3. **Peningkatan rig pada salinan `gerak-popo/`:**
   - Pemasangan kelopak mata ala Bingo (`BingoLid_*` + 7 properti `Head` + driver bulu mata) menggunakan sampel warna bulu kepala per sisi masing-masing kucing (bila belum ada di `halo-mata-hitam/`).
   - Penggantian mesh lengan `SM_Lengan.L/R` ke versi 4 jari berartikulasi (`691` verteks, shape keys `Santai/Kepal/Buka/Tunjuk/Genggam`) dengan **material & tekstur asli tiap kucing dipertahankan** serta driver terhubung ke `ARM_<Nama>` (`Hand.L/R["Tunjuk/Kepal/Buka/Genggam"]`).
   - Pemasangan rig bicara/viseme `SM_Rongga mulut` (`21` shape keys: `Basis`, `Jaw Mid`, `Jaw Open`, 10 viseme `Mouth A/I/U/E/O/MBP/FV/SZ/L/TD`, 8 ekspresi) melalui `ray_cast` langsung ke `SM_Kepala` karakter itu sendiri, dengan warna kontur mulut dari `profiles.palette(key)["smile"]` dan properti `Head["Mulut Manual"]`.
   - Pemasangan seluruh **71 Action Popo** (mempertahankan nama asli `AN_Popo_*`, terikat eksplisit ke `action_slot` Blender 5.3 pada NLA track `Gerak Popo`) serta pencatatan metadata lengkap di `gerak.json` dan `README.md` (termasuk daftar Action yang saat dipentaskan di adegan memerlukan properti atau partner sekunder).
   - Packing 4 tekstur karakter ke dalam `.blend` terkompresi (`compress=True`) agar portabel (termasuk saat dirender di Google Colab) sambil menjaga ukuran file ramping (~1,6–2,0 MB/karakter).

---

## 4. Status Implementasi, Validasi Numerik, & QA Visual (10/10 Kompatibel SELESAI)

Seluruh 10 karakter kompatibel telah dibangun via `tools/halo_cats/adapt_popo_motion.py --build`, divalidasi numerik via `--check` (Blender 5.3.0), dan diinspeksi visual lewat contact sheet `Ringkas.png` (`4×4` = 16 pose: 14 pose kunci dari 7 paket gerak + 2 close-up viseme `Mouth A` & `Mouth O`).

| # | Karakter | Paket Hasil (`characters/<id>/gerak-popo/`) | Ukuran `.blend` | Skala | Action & Frame | Max IK Error (`Foot` / `Hand`) | Min `Foot.z` (Lokal / Dunia) | Viseme Δ (`A` / `O`) | QA Visual (`Ringkas.png`) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | **`bambang`** | `Bambang_Gerak_Popo.blend`, `gerak.json`, `README.md`, `Ringkas.png` | `2,18 MB` | `1.18` | `71` / `4388f` | `0,00006` / `0,00008` | `0,2099` / `0,2477` | `0,1997` / `0,1964` | ✅ Lolos (Colab T4 OPTIX) |
| 2 | **`belang`** | `Belang_Gerak_Popo.blend`, `gerak.json`, `README.md`, `Ringkas.png` | `2,08 MB` | `0.98` | `71` / `4388f` | `0,00006` / `0,00008` | `0,2099` / `0,2057` | `0,1997` / `0,1964` | ✅ Lolos (Colab T4 OPTIX) |
| 3 | **`bobol`** | `Bobol_Gerak_Popo.blend`, `gerak.json`, `README.md`, `Ringkas.png` | `2,16 MB` | `0.72` | `71` / `4388f` | `0,00006` / `0,00008` | `0,2099` / `0,1512` | `0,1997` / `0,1964` | ✅ Lolos (Colab T4 OPTIX) |
| 4 | **`cupi`** | `Cupi_Gerak_Popo.blend`, `gerak.json`, `README.md`, `Ringkas.png` | `1,98 MB` | `0.96` | `71` / `4388f` | `0,00006` / `0,00008` | `0,2099` / `0,2016` | `0,1997` / `0,1964` | ✅ Lolos (perbaikan shader heterokromia `unwrap_existing_bingo_lid` + re-render & inspeksi ulang) |
| 5 | **`ido`** | `Ido_Gerak_Popo.blend`, `gerak.json`, `README.md`, `Ringkas.png` | `2,06 MB` | `0.70` | `71` / `4388f` | `0,00006` / `0,00008` | `0,2099` / `0,1470` | `0,1997` / `0,1964` | ✅ Lolos (Colab T4 OPTIX) |
| 6 | **`ireng`** | `Ireng_Gerak_Popo.blend`, `gerak.json`, `README.md`, `Ringkas.png` | `1,98 MB` | `1.00` | `71` / `4388f` | `0,00006` / `0,00008` | `0,2099` / `0,2099` | `0,1997` / `0,1964` | ✅ Lolos (Colab T4 OPTIX) |
| 7 | **`pobi`** | `Pobi_Gerak_Popo.blend`, `gerak.json`, `README.md`, `Ringkas.png` | `2,07 MB` | `0.70` | `71` / `4388f` | `0,00006` / `0,00008` | `0,2099` / `0,1470` | `0,1997` / `0,1964` | ✅ Lolos (Colab T4 OPTIX) |
| 8 | **`pobo`** | `Pobo_Gerak_Popo.blend`, `gerak.json`, `README.md`, `Ringkas.png` | `2,03 MB` | `0.70` | `71` / `4388f` | `0,00006` / `0,00008` | `0,2099` / `0,1470` | `0,1997` / `0,1964` | ✅ Lolos (Colab T4 OPTIX) |
| 9 | **`poncat`** | `Poncat_Gerak_Popo.blend`, `gerak.json`, `README.md`, `Ringkas.png` | `2,02 MB` | `0.70` | `71` / `4388f` | `0,00006` / `0,00008` | `0,2099` / `0,1470` | `0,1997` / `0,1964` | ✅ Lolos (Colab T4 OPTIX) |
| 10 | **`pontu`** | `Pontu_Gerak_Popo.blend`, `gerak.json`, `README.md`, `Ringkas.png` | `2,04 MB` | `0.70` | `71` / `4388f` | `0,00006` / `0,00008` | `0,2099` / `0,1470` | `0,1997` / `0,1964` | ✅ Lolos (Colab T4 OPTIX) |

### Catatan Temuan & Perbaikan QA Visual
- Pada putaran QA pertama di Colab T4 OPTIX, 9 dari 10 karakter bersih total, sementara `cupi` menampakkan mata abu-abu polos karena `characters/cupi/halo/Cupi_Halo.blend` sudah memiliki node `BingoLid_*` sebelum penyuntikan `Kelopak Senyum`, sehingga penghapusan `BingoLid_*` memutus rantai Color Ramp heterokromia.
- Perbaikan (`unwrap_existing_bingo_lid` + validasi rantai shader `Emission -> TEX_IMAGE` di `--check`) diterapkan di `tools/halo_cats/adapt_popo_motion.py`, `cupi` di-rebuild & lolos `--check`, lalu `characters/cupi/gerak-popo/Ringkas.png` dirender ulang dan diinspeksi ulang dengan mata heterokromia biru/putih-krem, kelopak senyum, 4 jari, dan viseme mulut kembali utuh.

### Ringkasan Catatan Action Solo vs Properti/Partner
- Seluruh **71/71 Action** berjalan bersih di `ARM_<Nama>` (0 tulang hilang, 0 constraint eksternal).
- **22 Action** siap pakai penuh secara solo tanpa properti/partner tambahan; **30 Action** membutuhkan properti adegan (`bola`, `kursi`, `meja`, `tangga`, `kasur`, `buku`, `papan`, `balustrade`, dll.) saat dipentaskan; dan **19 Action** membutuhkan rig partner sekunder (`Ido`/`Bobol`/`Belang`) di adegan. Rincian lengkap tercantum di `README.md` dan `gerak.json` masing-masing karakter.

