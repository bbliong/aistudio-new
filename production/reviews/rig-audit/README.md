# Audit §2A, §2B dan §3 · 12 pemeran

Pemeriksaan atas a7c6e5b dengan Blender 5.3.1, rig animator di `blender/characters/` dan GLB pilihan registry. Jalankan dari root dengan `blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/production/review_rigs.py` lalu `node project/showcase/tools/production/review-face.mjs`. Berkas JSON per karakter memuat hasil rig tersimpan. [Inventaris wajah](face.json) mencatat nama target dan simpangan maksimum dari metadata POSITION. Hasil lama dalam folder revisi dipertahankan sebagai riwayat.

## §2A · Tekukan

Kunci IK dimatikan saat mengukur acuan dan enam pose Halo, lalu dikembalikan. Sudut lokal hasil evaluasi dibandingkan dengan perintah untuk kedua sisi, toleransi 0,2°. Batas p99 regangan 2,35 dan p01 kompresi 0,25. Sebelas kucing lulus untuk pinggul 85° (p99 1,940) dan paha 75° dengan lutut 105° (1,962). Masing-masing masih memiliki 4 dan 8 sisi mesh di bawah 22% panjang semula. Periksa lipatan dari dekat. Pengukuran ini tidak menguji tabrakan maupun kontak lantai.

Naoki gagal di bahu 105° (p99 9,687 dan 232 sisi di atas 2,35) serta siku 85° (3,669 dan 57 sisi). Periksa sambungan lengan hoodie pada salinan. Uji ulang setelah koreksi bobot sebelum memutuskan perubahan topologi. Mulut Halo dipertahankan.

## §2B · Rig tubuh

| Bagian | Hasil |
|---|---|
| Keluarga | 11 kerangka Halo dengan 54 joint di GLB dan satu Naoki dengan tujuh skin. Empat kaki memakai kerangka Halo yang sama dan profil transisi. Bukti visual Popo belum membuktikan 11 karakter pada empat kaki. |
| Tubuh dan anggota gerak | Pinggul, punggung, dada (Spine2 pada Naoki), kepala, bahu, lengan, tangan, jari dan kaki terpetakan. Halo tidak memiliki Neck dan Toe mandiri di profil. Naoki memiliki Neck dan ToeBase. Rambut dan hoodie belum punya kontrol sekunder khusus yang terpetakan. |
| IK/FK dan tangan | Ada target tangan dan kaki. Empat driver pengaruh IK pada rig utama Naoki. Di Halo IK kaki aktif dan tangan nol, tanpa driver dari sakelar IK_FK di armature. Pemutar memiliki solusi jangkauan lengan. Peralihan tanpa loncatan belum diuji. |
| Kaki | PROD_FootFloorLock membatasi Z minimum. FootLock belum menggerakkan constraint untuk mempertahankan posisi horizontal. Kontak pilot hanya membuktikan adegan itu. |
| ROOT, COG, tatapan | Pergeseran lokal X sebesar 0,1 pada masing-masing CTRL_ROOT, CTRL_COG dan CTRL_GazeTarget tidak mengubah matriks tulang deformasi untuk 12 rig. Pemutar menggunakan Gaze Halo dan Look Naoki tersendiri. |
| Squash/stretch | Properti tersedia. Tidak ditemukan driver armature yang menerapkannya beserta pembatas deformasi. |
| Koreksi ekstrem | Enam shape key koreksi per kucing, delapan pada Naoki di Blender. Belum ada bukti semua koreksi dibakar ke pemutaran GLB. Halo memuat klip terpisah, Naoki memiliki 14 klip internal. |

## §3 · Wajah

Hitungan hanya peran face.* dan mouth.*. Semua punya setidaknya satu target dengan simpangan tercatat di atas 0,00001. Beberapa peran merupakan sakelar tampilan atau bagian kelopak. Jumlah ekspresi independen yang terbaca dapat lebih kecil.

- Ido, Popo, Cupi, Belang, Bobol, Pontu masing-masing 51. Ireng, Bambang, Poncat, Pobi, Pobo masing-masing 47, tanpa CheekRaise dan BlushPop kiri/kanan.
- Halo memiliki kedip, squint, EyeWide, LowerLidRaise, alis terpisah, pupil, pipi, NoseTwitch, Jaw.Mid, senyum, grin, smirk, tawa, sedih, menangis, pucker, stretch, lidah, quiver serta A/I/U/E/O/MBP/FV/SZ/L/TD. Tatapan melalui joint Gaze. Telinga dan ekor bisa digerakkan. Respons otomatis terhadap arah suara, takut, marah, sedih serta kontrol kumis dan moncong mandiri belum terbukti.
- Naoki memiliki 49 peran termasuk EyeActive dan MouthActive. Arah lirikan, kedip, alis, pupil, kelopak, pipi, smirk, tawa, mulut terbuka, frown, tears, stretch dan pucker tersedia. Squint memakai kedip parsial. O dan MBP punya target khusus, beberapa fonem lain memakai campuran. Belum ada kontrol mandiri setara Grin, Quiver, TongueOut dan rahang. Pose Jahil menampilkan lidah melalui pergantian mesh.
- [Sembilan pose Naoki](naoki.png) dalam [demo 8 detik](http://127.0.0.1:4175/tools/production/preview.html#ekspresi). Mata mulai 0,55 dtk, alis 1,16, kepala 1,46, dada 1,78. Senyum kecil dan jahil masih mirip, bentuk mata berubah saat overlay aktif. Tawa memakai klip Senyum ke Jahil Asli. Ekspresi bebas pada semua tahap pergantian mesh belum terbukti. [Pembanding klip asli](transition.png).

Prioritas berikutnya ialah menyelaraskan mata dan bibir Naoki saat overlay aktif, menguji alis satu sisi dalam close-up dan memeriksa perbedaan bentuk senyum. Kemudian sambungkan kontrol tubuh, uji kontak saat berpindah IK/FK dan ukur kembali hoodie.
