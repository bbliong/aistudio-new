# Naoki v2

Naoki memakai jaket biru berlis oranye dan popok putih dengan dua perekat biru muda. Kakinya tetap telanjang. Versi ini terpisah dari paket ilustrasi 2D dan percobaan Blender dalam folder `halo`.

## Memakai rig di Blender 5.3

- Buka `Naoki_Rig.blend` untuk membuat pose. Pilih tulang di Pose Mode. Gunakan tombol Overlays untuk menyembunyikan kontrol. F12 merender melalui kamera studio.
- Pilih `Head` lalu buka Bone Properties → Custom Properties. Gunakan **Tatapan tajam** untuk mengatur bentuk mata, pupil, alis dan senyum. Nilai 1 memberi tatapan menyipit dengan senyum miring. Nilai 0 mengembalikan mata bulat dan senyum ceria. Atur `Blink.L`, `Blink.R` dan `Jaw Open` dari 0 sampai 1. Geser `Gaze` untuk mengarahkan mata. Geser `Brow.L` dan `Brow.R` secara vertikal.
- Putar `UpperArm`, `Forearm` dan `Hand` untuk pose FK. Untuk IK, tampilkan koleksi tulang **04 • Tangan IK** dan ubah properti IK pada `IK_Hand.L` atau `IK_Hand.R` menjadi 1. Gunakan `Pole_Elbow` untuk menentukan arah siku. Jari mengikuti kepalan tangan.
- Geser `Hips` untuk merendahkan badan. Pindahkan `IK_Foot.L` atau `IK_Foot.R` untuk melangkah. `Root` memindahkan seluruh karakter.
- Empat aset pose tersedia di Asset Browser → Current File. Pilih semua kontrol sebelum menerapkan pose.
- Buka `Naoki_Halo.blend` dan tekan Space untuk memutar sapaan selama 5 detik pada 24 fps. Naoki memulai dengan tatapan tajam, berkedip, tersenyum sambil melambai lalu kembali ke ekspresi awal. Animasi ada di NLA Editor pada strip **Halo!**.

## Referensi dan kredit

Diadaptasi dari [Kotarou - Gakuen Babysitters](https://sketchfab.com/3d-models/kotarou-gakuen-babysitters-f1d8336d5b1a45b0a1cb87545bfcee3c) karya [Cao Anh](https://sketchfab.com/caoanhit). Metadata GLB mencantumkan [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Pertahankan atribusi, tautan dan keterangan perubahan saat membagikan adaptasi.

Geometri dasar memakai `source/kotarou4.fbx` dari ZIP. Atlas 2048 × 2048 dari GLB tertanam di kedua berkas Blender dan dipakai untuk motif ritsleting dan warna telinga bagian dalam. Perubahan mencakup topologi wajah, rambut, mata, mulut, badan, lengan, kaki, potongan jaket, popok, rig, ekspresi, animasi dan pencahayaan studio.

Untuk membuat ulang dari direktori proyek, gunakan kedua unduhan asli dan jalankan perintah berikut. Opsi `--replace` menimpa hasil Blender v2. Simpan salinan perubahan manual terlebih dahulu.

```powershell
blender -b --factory-startup --python-exit-code 1 --python tools/naoki_v2/build.py -- "kotarou-gakuen-babysitters.zip" "kotarou_-_gakuen_babysitters.glb" --replace
```
