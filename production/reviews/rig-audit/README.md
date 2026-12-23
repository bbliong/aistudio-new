# Audit §2A, §2B dan §3 · 12 pemeran

Pemeriksaan terbaru diperbarui setelah pembaruan §2B di `blender/tools/production/audit_and_rig_body.py` dan audit Naoki v10 (`r004`, draf) dengan Blender 5.3.0. Jalankan dari root dengan `blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/production/review_rigs.py` lalu `node project/showcase/tools/production/review-face.mjs`. Berkas JSON per karakter memuat hasil rig tersimpan. [Inventaris wajah](face.json) mencatat nama target dan simpangan maksimum dari metadata POSITION.

## §2A · Tekukan

Kunci IK dimatikan saat mengukur acuan dan enam pose Halo, lalu dikembalikan. Sudut lokal hasil evaluasi dibandingkan dengan perintah untuk kedua sisi, toleransi 0,2°. Batas p99 regangan 2,35 dan p01 kompresi 0,25. Sebelas kucing lulus penuh 6/6 pose termasuk pinggul 85° (p99 1,940) dan paha 75° dengan lutut 105° (1,962). Masing-masing masih memiliki 4 dan 8 sisi mesh di bawah 22% panjang semula. Pengukuran ini tidak menguji tabrakan maupun kontak lantai.

- **Naoki `r002` / `r004` (riwayat):** gagal di bahu 105° (`p99` 9,687 / 9,501) dan siku 85° (`3,669` / `3,411`) akibat selaput ketiak hoodie Meshy.
- **Naoki v10 `r005` (`accepted_asset`, `exceptions: []`):** [audit deformasi](../naoki/r005/deformation-audit.json), [laporan G1](../naoki/r005/report.json), [turnaround 360°](../naoki/r005/turnaround.png), [6 pose deformasi](../naoki/r005/deformation.png), dan [9 beat akting & kedip](../naoki/r005/acting.png). Setelah pemisahan lokal celah ketiak hoodie (`blender/tools/production/fix_naoki_v10_armpit.py`, 526 sisi selaput dihapus + 382 sisi penutup UV biru hoodie + pemisahan bobot badan/lengan + bake `Globe contact • live` ke 40 shape key), **seluruh 12/12 rig produksi kini LULUS 100% pose FK ekstrem**: Naoki `r005` lulus bahu 60° (`p99 = 1.347`), bahu 90° (`1.606`), bahu 105° (`1.746` pada rig produksi / `1.683` pada sumber), siku 85° (`1.504` / `1.378`), pergelangan (`1.310`), pinggul (`1.561`), dan lutut (`1.742`) dengan **0 galat** pada 41 morph wajah & kelopak mata tertutup rapi saat berkedip. Mulut Halo dipertahankan.

## §2B · Rig tubuh

| Bagian | Hasil |
|---|---|
| Keluarga | 11 kerangka Halo (`HALO_BIPED`, 54 joint di GLB + `HALO_QUADRUPED` transisi) dan satu Naoki (`NAOKI_HUMAN`). Bukti visual Popo belum membuktikan 11 karakter pada empat kaki. |
| Tubuh dan anggota gerak | Pinggul, punggung, dada (`Spine2` pada Naoki), kepala, bahu, lengan, tangan, jari dan kaki terpetakan. Halo tidak memiliki Neck dan Toe mandiri di profil. Naoki memiliki Neck dan ToeBase. Rambut dan hoodie belum punya kontrol sekunder khusus yang terpetakan. |
| IK/FK dan tangan | **Tersambung di 12/12 rig produksi.** Keempat sakelar `IK_FK_Arm.L/R` dan `IK_FK_Leg.L/R` menggerakkan driver `.influence` constraint IK pada **seluruh 11 kucing Halo** (menyambung ke constraint `IK • Hand/Foot.L/R` bawaan) maupun **Naoki** (`PROD_IK_Arm/Leg.L/R`). Peralihan tanpa loncatan (*IK/FK snapping*) belum diuji otomatis. |
| Kaki | **Tersambung di 12/12 rig produksi.** `FootLock.L/R` menggerakkan driver `.influence` pada `PROD_FootFloorLock` (`LIMIT_LOCATION` `min_z = 0` ruang dunia). Kontak posisi horizontal penuh saat melangkah masih bergantung pada target `IK_Foot.L/R` di bawah `Root` (terpisah dari `CTRL_COG`). |
| ROOT, COG, tatapan | **Terverifikasi menggerakkan tulang deformasi di 12/12 rig produksi (`review_rigs.py`).** Pergeseran `CTRL_ROOT` (+0,1 X) menggerakkan **42/42 tulang deformasi** di seluruh 11 Halo dan **34/34** di Naoki. `CTRL_COG` menggerakkan **42/42** (Halo, terpisah dari `IK_Foot`) dan **34/34** (Naoki). `CTRL_GazeTarget` sejajar sumbu depan `Head` (galat rest 0,000°) dengan `PROD_GazeHeadTrack` (`DAMPED_TRACK` 0,45) + `PROD_GazeEyeFollow` di `Gaze` Halo, menggerakkan **5 tulang deformasi** di Halo dan **1** (`mixamorig:Head`) di Naoki. |
| Squash/stretch | **Tersambung di 12/12 rig produksi.** Properti `SquashStretch` menggerakkan driver skala penjaga volume (`scale.y = clamp(sw, 0.86, 1.16)^0.5`, `scale.x = scale.z = 1 / clamp^0.25`) pada `Spine` dan `Chest`/`Spine2` (identitas pada `1.0`). |
| Koreksi ekstrem | Enam shape key koreksi ber-driver per kucing Halo, delapan pada Naoki di Blender. Belum ada bukti semua koreksi dibakar ke pemutaran GLB. Halo memuat klip terpisah, Naoki memiliki 14 klip internal (`r002`) dan 688 klip eksternal (`r004`). |

## §3 · Wajah

Hitungan hanya peran face.* dan mouth.*. Semua punya setidaknya satu target dengan simpangan tercatat di atas 0,00001. Beberapa peran merupakan sakelar tampilan atau bagian kelopak. Jumlah ekspresi independen yang terbaca dapat lebih kecil.

- Ido, Popo, Cupi, Belang, Bobol, Pontu masing-masing 51. Ireng, Bambang, Poncat, Pobi, Pobo masing-masing 47, tanpa CheekRaise dan BlushPop kiri/kanan.
- Halo memiliki kedip, squint, EyeWide, LowerLidRaise, alis terpisah, pupil, pipi, NoseTwitch, Jaw.Mid, senyum, grin, smirk, tawa, sedih, menangis, pucker, stretch, lidah, quiver serta A/I/U/E/O/MBP/FV/SZ/L/TD. Tatapan melalui joint Gaze. Telinga dan ekor bisa digerakkan. Respons otomatis terhadap arah suara, takut, marah, sedih serta kontrol kumis dan moncong mandiri belum terbukti.
- Naoki `r002` memiliki 49 peran termasuk EyeActive dan MouthActive. Naoki v10 `r004` (draf) mengganti overlay mata/mulut dengan 1 mesh utuh `Naoki · Face & Body`, 41 morph target asli + rotasi bola mata kaku (`Gaze Mount.L/R`) untuk 9 tahap ekspresi, kedip, 8 arah tatapan, dan 688 klip gerak.
- [Sembilan pose Naoki r002](naoki.png) dan [sembilan tahap ekspresi Naoki v10 r004](../naoki/r004/acting.png) dalam [demo 8 detik](http://127.0.0.1:4175/tools/production/preview.html#ekspresi).

Prioritas berikutnya: (1) putuskan apakah ketiak hoodie Naoki v10 (`r004`) dipisahkan/diretopologi di Blender sebelum promosi dari `draft` ke `accepted_asset`, atau dipromosikan dengan pengecualian terdokumentasi untuk angkat lengan ≥60°; (2) penilaian visual klip eksternal terkurasi sebelum dipakai di episode penuh; (3) kompres ulang master `blender/characters/bambang/Bambang.blend` jika ingin lulus 69/69 tes ukuran < 5 MiB.
