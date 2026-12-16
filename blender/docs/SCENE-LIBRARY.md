# Pustaka Scene Gaya Bluey — *Peta Bintang Ruang Tamu* (Tahap 5)

Dokumen ini mendokumentasikan pustaka scene reproduksibel bergaya Bluey di `blender/characters/popo/scene-library/` yang dibangun dari **karakter Halo kita saja** (`Popo`, `Cupi`, `Bambang`, `Bobol` — hasil rig bicara Popo + adaptasi Tahap 3, tanpa menyentuh `references/characters/bluey/` maupun `references/characters/bingo/`), memanfaatkan pustaka gerak **71 latihan Popo** dan rig bicara **21 shape key viseme** dalam **satu rangkaian adegan pendek koheren 16 shot di satu lokasi tunggal** (`Ruang Keluarga Pastel`, `960 frame` = `40,0 detik` @ `24 fps`).

---

## 1. Konsep Adegan & Geografi Lokasi Tunggal

- **Judul rangkaian:** *Peta Bintang Ruang Tamu* (dialog orisinal Bahasa Indonesia).
- **Lokasi tunggal:** **Ruang Keluarga Pastel** bergaya `shared/backgrounds/living_room.jpg` — dinding krem bergaris vertikal, lantai papan kayu madu, langit-langit pastel + lis mahkota (agar sudut rendah tetap tertutup arsitektur utuh), karpet oval koral-krem di pusat sumbu, sofa koral, lukisan bukit kiri, pintu lorong di sisi kiri, jendela cerah + tanaman pot + rak buku kanan, dua bantal lantai tetap, dan **Meja Peta Bintang (`drawing_sheet`)** di tengah-kanan.
- **Ringkasan alur koheren:**
  1. **Pembukaan & Geografi (`S01–S03`)** — Popo mengajak Cupi dan Bambang membuat peta bintang; Bobol berlari masuk dari pintu kiri membawa bola toska; Popo (kiri) dan Cupi (kanan) mengapit meja gambar.
  2. **Pencarian Keping Bintang (`S04–S07`)** — Pasangan shot/reverse-shot Popo ↔ Cupi menanyakan letak bintang kayu; cut-in sudut tinggi ke kertas peta & krayon di meja; long shot sudut tinggi memperlihatkan blocking lantai dan bola toska menggelinding.
  3. **Penemuan & Kontras Tinggi-Rendah (`S08–S12`)** — Bambang (tinggi `1,18`) datang dari sisi kanan membawa bintang kayu emas dilihat dari sudut rendah (POV anak), dibalas CU sudut rendah Popo menengadah kagum lalu CU sudut tinggi Bambang tersenyum menunduk; cut-in sejajar permukaan meja ke bintang emas; Popo memasang bintang ke tengah peta.
  4. **Ajakan & Penutup Bookend (`S13–S16`)** — Pasangan shot/reverse-shot Bobol (kiri) ↔ Cupi sudut rendah (kanan); CU emosi puncak Popo; lalu wide shot sudut tinggi (bookend `S01`) menampilkan keempat sahabat mengelilingi peta bintang.

### Pemeran (Karakter Halo Kita Saja)

| ID | Nama | Skala | Sumber `.blend` (Salinan Bersih) | Sisi Layar Baku | Peran |
| --- | --- | --- | --- | --- | --- |
| `popo` | **Popo** | `0,70` | `characters/popo/bicara/Popo_Bicara.blend` | **Kiri (`X < 0`)** → menghadap kanan (`+X`) | Anak kecil utama, pemimpin Peta Bintang |
| `cupi` | **Cupi** | `0,96` | `characters/cupi/gerak-popo/Cupi_Gerak_Popo.blend` | **Kanan (`X > 0`)** → menghadap kiri (`-X`) | Kakak kreatif bermata heterokromia utuh |
| `bambang` | **Bambang** | `1,18` | `characters/bambang/gerak-popo/Bambang_Gerak_Popo.blend` | **Kanan (`X > 0`)** → menghadap kiri (`-X`) | Ayah/dewasa tinggi (acuan kontras sudut rendah/tinggi) |
| `bobol` | **Bobol** | `0,72` | `characters/bobol/gerak-popo/Bobol_Gerak_Popo.blend` | **Kiri (`X < 0`)** → menghadap kanan (`+X`) | Sahabat kecil masuk dari pintu lorong kiri |

---

## 2. Aturan Sumbu 180°, Arah Layar, & Eyeline Match

### A. Sumbu Aksi 180° (`axis180`)
- **Garis sumbu aksi:** Membentang Timur–Barat di sepanjang `Y = 0,35` (dari Pintu Lorong / Bobol / Popo di sisi kiri `X ∈ [-3,0, -0,7]` menuju Meja Peta / Cupi / Bambang di sisi kanan `X ∈ [+0,45, +3,0]`).
- **Kunci satu sisi kamera:** Seluruh **16 kamera** berada ketat di sisi Selatan (`-Y`, seluruh `cameraPos.y ∈ [-10,14, -2,91]`, jauh di depan `Y = 0,35`, azimuth terbatas di `[-18°, +18°]`). Tidak ada satu pun cut yang menyeberangi garis 180°.
- **Arah layar konsisten:**
  - `Bobol` & `Popo` selalu menempati paruh kiri interaksi dan menghadap/menatap **ke kanan layar (`screen_right`, `rotZ > 0`, `gaze.x > 0`)**, termasuk lintasan masuk dari pintu kiri (`S02`).
  - `Cupi` & `Bambang` selalu menempati paruh kanan interaksi dan menghadap/menatap **ke kiri layar (`screen_left`, `rotZ < 0`, `gaze.x < 0`)**.
- **Validasi 3D otomatis (`--check`):** Setiap shot pasangan diuji tidak hanya dari `rotZ` statis, melainkan dari vektor wajah 3D ter-evaluasi (`Gaze.head - Head.head` diproyeksikan ke `cam_right`) sehingga putaran tulang bawaan Action pustaka tidak pernah membalik arah tatapan.

### B. Definisi 3 Angle Kamera (Terukur & Terasa Secara Visual)
Seluruh kamera memakai proyeksi **perspektif telephoto bergaya Bluey** (`lens = 46–116 mm`) agar proporsi ilustrasi tetap ramah sekaligus memunculkan kedalaman perspektif nyata untuk tiap angle:
- **Sejajar Mata (`eye_level`, 9 shot):** `|pitchDeg| ≤ 3,0°` (`cam.z ≈ target.z`). Garis dinding & lantai horizontal datar khas Bluey (`S01, S02, S03, S04, S05, S11, S12, S13, S15`).
- **Sudut Rendah (`low_angle`, 3 shot):** `pitchDeg ∈ [+13°, +15°]` (`cam.z < target.z - 0,5 m`). Kamera berada rendah menengadah ke atas sehingga sosok Bambang terasa tinggi (POV anak di `S08`), kagum Popo terasa lega (`S09`), dan semangat Cupi terasa heroik (`S14`).
- **Sudut Tinggi (`high_angle`, 4 shot):** `pitchDeg ∈ [-34°, -16°]` (`cam.z > target.z + 1,0 m`). Kamera berada tinggi menunduk sehingga tata letak kertas peta (`S06`), blocking lantai & bola menggelinding (`S07`), tatapan hangat dewasa menunduk (`S10`), dan komposisi kelompok penutup (`S16`) terbaca menyeluruh.

### C. Pasangan Eyeline Match & Rantai Insert

| Pasangan / Rantai | Shot | Jenis Kontinuitas | Arah Tatap & Pembuktian |
| --- | --- | --- | --- |
| **`pair_A`** | `S04` ↔ `S05` | Shot / Reverse-Shot Sejajar Mata | `S04` MCU Popo (kiri, `az=+16°`, tatap `screen_right →`) ↔ `S05` MCU Cupi (kanan, `az=-16°`, tatap `screen_left ←`). Keduanya tetap di sisi `-Y`. |
| **`pair_B`** | `S08` ↔ `S09` ↔ `S10` | Eyeline Vertikal + Horizontal (Rendah ↔ Tinggi) | `S08` MS Rendah Bambang (`+15°`, kanan, tatap `screen_left_down ↙`) ↔ `S09` CU Rendah Popo (`+13°`, kiri, menengadah `screen_right_up ↗`) ↔ `S10` CU Tinggi Bambang (`-16°`, kanan, menunduk `screen_left_down ↙`). |
| **`pair_C`** | `S13` ↔ `S14` | Shot / Reverse-Shot Kontras Angle | `S13` MCU Sejajar Bobol (kiri, `az=+18°`, tatap `screen_right →`) ↔ `S14` MCU Rendah Cupi (kanan, `az=-18°`, `+13°`, tatap `screen_left ←`). |
| **`insert_A`** | `S05` → `S06` | Look-to-Insert | Cupi mengarahkan perhatian ke meja di `S05` → `S06` Insert sudut tinggi (`-34°`) menampilkan kertas peta & dua krayon di meja. |
| **`insert_B`** | `S11` → `S12` | Insert-to-Match-Action | `S11` Insert sejajar permukaan meja menampilkan bintang kayu emas di atas peta → `S12` MS Popo gembira memasang bintang disambut Bobol & Cupi. |

---

## 3. Tabel Lengkap 16 Shot (`shot.json`)

Cakupan framing: **Wide (`2`)**, **Long (`2`)**, **Medium (`3`)**, **MCU (`4`)**, **CU (`3`)**, **Insert (`2`)** = **16 shot (6/6 framing, 3/3 angle)**.

| Shot | Frame (`qaFrame`) | Framing | Angle (`pitch`) | Kamera (`pos` · `az` · `lens`) | Pemeran & Arah Layar | Action Pustaka Popo | Dialog Orisinal (ID) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `S01` | `1–60` (`F34`) | **Wide (WS)** | Sejajar Mata (`-2°`) | `[0.15, -10.14, 1.85]` · `0°` · `48mm` | Popo (kiri →), Cupi & Bambang (kanan ←) | `AN_Popo_06_sway`, `AN_Popo_focus_art_and_person`, `AN_Popo_46_soften` | Popo: *"Wah, ruang tamu cerah sekali! Ayo bikin peta bintang!"* |
| `S02` | `61–120` (`F94`) | **Long (LS)** | Sejajar Mata (`-1.5°`) | `[-2.32, -10.14, 1.66]` · `-8°` · `56mm` | Bobol (kiri masuk →), Popo, Cupi (kanan ←) | `AN_Popo_12_kicks`, `AN_Popo_25_glance`, `AN_Popo_49_present` | Bobol: *"Tunggu aku! Aku bawa bola toska buat main bareng!"* |
| `S03` | `121–180` (`F152`) | **Medium (MS)** | Sejajar Mata (`-2°`) | `[0.96, -8.79, 1.88]` · `+4°` · `68mm` | Popo (kiri →) & Cupi (kanan ←) di meja | `AN_Popo_43_explain`, `AN_Popo_table_hold_talk` | Popo: *"Kita taruh tanda bintang di tengah kertas ini ya!"* |
| `S04` | `181–240` (`F212`) | **MCU** | Sejajar Mata (`-1°`) | `[1.34, -6.57, 1.54]` · `+16°` · `92mm` | **Pair A1:** Popo (kiri →) | `AN_Popo_49_present`, `AN_Popo_46_soften` | Popo: *"Tapi keping bintang kayunya di mana ya, Cupi?"* |
| `S05` | `241–300` (`F272`) | **MCU** | Sejajar Mata (`-1°`) | `[-1.12, -7.46, 2.16]` · `-16°` · `88mm` | **Pair A2:** Cupi (kanan ←, heterokromia) | `AN_Popo_43_explain`, `AN_Popo_hold_doubt_gaze` | Cupi: *"Coba cek dekat meja gambar dan bantal dulu, Po!"* |
| `S06` | `301–360` (`F330`) | **Insert (INS)** | **Tinggi** (`-34°`) | `[0.81, -2.91, 2.71]` · `+6°` · `108mm` | **Insert A:** Meja gambar + peta + krayon | `AN_Popo_hold_doubt_gaze`, `AN_Popo_focus_art_and_person` | *(Tanpa dialog — jeda baca detail peta)* |
| `S07` | `361–420` (`F392`) | **Long (LS)** | **Tinggi** (`-24°`) | `[-1.50, -9.24, 5.55]` · `-8°` · `58mm` | Bobol (kiri →), Popo (tengah →), Cupi (kanan ←) + bola | `AN_Popo_catch`, `AN_Popo_ball_peek`, `AN_Popo_explain_to_hip` | Bobol: *"Eh, bolaku menggelinding dekat bantal, bukan bintangnya!"* |
| `S08` | `421–480` (`F452`) | **Medium (MS)** | **Rendah** (`+15°`) | `[-0.45, -7.75, 0.05]` · `-15°` · `72mm` | **Pair B1:** Bambang (kanan ↙) bawa bintang | `AN_Popo_49_present`, `AN_Popo_06_sway` | Bambang: *"Aha! Lihat apa yang Ayah temukan di rak buku!"* |
| `S09` | `481–540` (`F512`) | **CU** | **Rendah** (`+13°`) | `[0.96, -5.46, 0.17]` · `+16°` · `106mm` | **Pair B2:** Popo (kiri ↗) kagum menengadah | `AN_Popo_plead_hands_cheek`, `AN_Popo_46_soften` | Popo: *"Wah! Itu bintang emas untuk peta kita!"* |
| `S10` | `541–600` (`F572`) | **CU** | **Tinggi** (`-16°`) | `[-0.70, -7.03, 4.70]` · `-18°` · `82mm` | **Pair B3:** Bambang (kanan ↙) menunduk | `AN_Popo_46_soften`, `AN_Popo_06_sway` | Bambang: *"Ayo pasang sama-sama, tapi Popo yang memimpin ya."* |
| `S11` | `601–660` (`F630`) | **Insert (INS)** | Sejajar Mata (`-3°`) | `[0.12, -3.83, 0.79]` · `-4°` · `112mm` | **Insert B:** Bintang kayu emas di atas peta | `AN_Popo_06_sway`, `AN_Popo_46_soften` | *(Tanpa dialog — aksen visual bintang emas)* |
| `S12` | `661–720` (`F692`) | **Medium (MS)** | Sejajar Mata (`-1.5°`) | `[-0.94, -9.06, 1.75]` · `-6°` · `66mm` | Bobol (kiri), Popo (tengah →), Cupi (kanan ←) | `AN_Popo_pickup`, `AN_Popo_12_kicks`, `AN_Popo_laugh_together` | Popo: *"Hore! Bintangnya pas sekali di tengah peta!"* |
| `S13` | `721–780` (`F752`) | **MCU** | Sejajar Mata (`-1°`) | `[0.64, -6.62, 1.59]` · `+18°` · `90mm` | **Pair C1:** Bobol (kiri →) mengajak | `AN_Popo_redirect_invite_lr`, `AN_Popo_46_soften` | Bobol: *"Sekarang kita main petualangan ruang tamu, yuk!"* |
| `S14` | `781–840` (`F812`) | **MCU** | **Rendah** (`+13°`) | `[-1.19, -6.96, 0.28]` · `-18°` · `88mm` | **Pair C2:** Cupi (kanan ←, heterokromia) | `AN_Popo_47_point`, `AN_Popo_06_sway` | Cupi: *"Setuju! Aku jadi pemandu peta bintangnya!"* |
| `S15` | `841–900` (`F872`) | **CU** | Sejajar Mata (`+1°`) | `[0.87, -5.96, 1.33]` · `+14°` · `100mm` | Popo (kiri →) ekspresi bangga puncak | `AN_Popo_44_rub` | Popo: *"Tim Bintang Ruang Tamu siap berangkat!"* |
| `S16` | `901–960` (`F932`) | **Wide (WS)** | **Tinggi** (`-20°`) | `[0.15, -9.70, 5.07]` · `0°` · `46mm` | 4 karakter mengelilingi meja peta bintang | `AN_Popo_join_group_huddle`, `AN_Popo_spin_star`, `AN_Popo_laugh_together`, `AN_Popo_head_pat_receive` | Popo: *"Ayo mulai petualangannya, semuanya!"* |

**Total Action pustaka Popo unik terpakai:** **18 Action** dari 6 paket (`studi-gerak`, `gerak-fisik`, `gerak-lari`, `gerak-benda`, `gerak-interaksi`, `gerak-akting`) + rig bicara/viseme 21 shape key `SM_Rongga mulut`.

---

## 4. Cara Pakai Ulang Pustaka Scene

### A. Memakai Kamera Preset Langsung dari `Scene_Library.blend` atau `shot.json`
1. **Append kamera & set ruang keluarga di Blender:**
   - Buka adegan baru → *File → Append* → `characters/popo/scene-library/Scene_Library.blend` → `Collection/Ruang_Keluarga_Pastel` (set ruang tamu lengkap) dan `Collection/Kamera Pustaka` (`Kamera_S01` s.d. `Kamera_S16`).
   - Pilih kamera sesuai kebutuhan beat (mis. `Kamera_S04` & `Kamera_S05` untuk dialog MCU berpasangan sejajar mata; `Kamera_S08`/`S09`/`S10` untuk dialog anak–dewasa kontras rendah–tinggi; `Kamera_S06`/`S11` untuk insert properti meja).
2. **Membaca preset kamera secara programatis dari `shot.json`:**
   ```python
   import json
   meta = json.loads(open("characters/popo/scene-library/shot.json", encoding="utf-8").read())
   mcu_pair = [s for s in meta["shots"] if s["eyeline"]["pairId"] == "pair_A"]
   # Setiap entri menyediakan: cameraPos, targetPos, azimuthDeg, pitchDeg, lensMm, axisY
   ```
3. **Menukar karakter Halo (10 kucing kompatibel Tahap 3):**
   - Di `tools/halo_cats/build_scene_library.py`, ganti atau tambah entri pada `CAST_SPECS` mengarah ke `characters/<id>/gerak-popo/<Nama>_Gerak_Popo.blend` (`belang`, `ido`, `ireng`, `pobi`, `pobo`, `poncat`, `pontu`, dll.). Seluruh 71 Action Popo dan 21 shape key viseme langsung terpasang otomatis dengan skala kanonik masing-masing.
4. **Menambahkan shot baru tanpa melanggar sumbu 180°:**
   - Pastikan `cameraPos[1] < AXIS_Y - 1.5` (`-Y` side) dan `|azimuthDeg| <= 35°`.
   - Untuk karakter sisi kiri menatap kanan (`screen_right`), gunakan `rotZ > 0`, `gaze.x > 0`, dan `az > 0`. Untuk sisi kanan menatap kiri (`screen_left`), gunakan `rotZ < 0`, `gaze.x < 0`, dan `az < 0`.
   - Selalu jalankan `--check` agar kontrak IK, tinggi lantai, anti-tumpang-tindih, sightline raycast, viseme, dan proyeksi 3D arah wajah (`eval_dot`) tervalidasi otomatis.

### B. Perintah Reproduksi & Verifikasi

```bash
BLENDER=/home/bbliong/tools/blender-5.3.0-linux-x64/blender

# 1. Bangun ulang Scene_Library.blend, shot.json, dan README.md
$BLENDER -b --factory-startup --disable-autoexec --python-exit-code 1 \
  -P tools/halo_cats/build_scene_library.py -- --build

# 2. Validasi numerik penuh (IK, lantai, sumbu 180°, sightline, 3D eyeline, viseme, tekstur)
$BLENDER -b --factory-startup --disable-autoexec --python-exit-code 1 \
  -P tools/halo_cats/build_scene_library.py -- --check

# 3. Render QA stills ke direktori sementara lalu gabungkan ke Ringkas.png & Pose.png
$BLENDER -b --factory-startup --disable-autoexec --python-exit-code 1 \
  -P tools/halo_cats/build_scene_library.py -- --render-qa /tmp/scene_lib_qa
PYTHONDONTWRITEBYTECODE=1 python3 tools/halo_cats/build_scene_library.py \
  --compose-qa /tmp/scene_lib_qa characters/popo/scene-library
rm -rf /tmp/scene_lib_qa

# 4. Jalankan seluruh unit test Python
PYTHONDONTWRITEBYTECODE=1 python3 -m unittest discover -s test -p "test_*.py"
```
