# Ido Meshy

[Pratinjau berdampingan](Ido.png) · [Blender](Ido_Meshy.blend) · [GLB dua kaki](../../../../shared/characters/ido/ido_meshy_2.glb) · [GLB empat kaki](../../../../shared/characters/ido/ido_meshy_4.glb)

Di folder `rig-gambar`, jalankan `npm run preview:studio`. Pilih **Ido → Bandingkan Ido Meshy** atau buka [pratinjau lokal](http://127.0.0.1:4175/ido-meshy.html). Seret model atau tekan panah kiri dan kanan untuk memeriksa siluetnya.

Setelah membangun ulang kedua GLB (`node rig-gambar/tools/ido-meshy/build.mjs <folder rest>`), jalankan `node rig-gambar/tools/ido-meshy/support.mjs` dan `node rig-gambar/tools/ido-meshy/clearance.mjs <folder rest>` dari akar repo. `support.mjs` mencuplik GLB empat kaki dan gagal bila gerakan berjalan mengangkat kedua kaki depan sekaligus atau kakinya lepas dari pasangan diagonalnya; `clearance.mjs` mencuplik seluruh klip dua kaki dan gagal bila telapak atau lengan masih menembus volume kepala (lengan pendek dilipat keluar dari kepala oleh `pose.mjs`).

| Koleksi | Sumber Meshy | Armature | Action |
|---|---|---|---|
| Ido \| 2 kaki | `meshy_0d64a3c3-5e2c-468f-a970-b681d14b6a42.glb` | `ARM_Ido_2` | `Ido_2_Menoleh` |
| Ido \| 4 kaki | `meshy_768fce07-4372-4f03-8275-6200b85ba1ca.glb` | `ARM_Ido_4` | `Ido_4_Menoleh` |

Kedua rig memakai 17 tulang, skala profil Ido 0,70 yang sudah diterapkan dan satu gerakan menoleh sepanjang 96 frame pada 24 fps. Bulu mata, rona pipi dan garis senyum mengikuti tulang Head. Di Blender, aktifkan Show Overlays untuk melihat tulang, pilih armature di Outliner dan gunakan Pose Mode. Untuk memakai satu koleksi sendiri, nolkan lokasi dan rotasi objek armature agar menghadap depan di pusat lantai.

Warna mengikuti atlas Body pada [Ido di Studio](../../../../shared/characters/ido/ido_showcase.glb). Bulu memakai `#342E30`, telapak `#58423B`, moncong `#46373A`, telinga dalam `#AD7771` dan bercak jingga `#D99048` dengan bayangan `#AE693F`. Posisi bercak mengikuti UV Meshy.

Blender menyimpan delapan tekstur 4K asli dan dua atlas warna 4K baru. Di Shader Editor, node **Ido | Palet Halo** memasok warna untuk Base Color dan Emission. Node **Meshy asli** menyimpan warna sumber. GLB memakai atlas Halo PNG 4K dengan peta normal dan metallic/roughness 1536 px.

[Master Halo](../Ido.blend) tetap dipakai untuk katalog 71 aksi dan lip-sync. Rig Meshy ini belum memiliki viseme, kontrol kedip, atau adaptasi gerakan Halo.
