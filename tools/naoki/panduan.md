# Naoki • Panduan rig Blender

Buka Naoki_Rig.blend untuk membuat animasi dari pose netral. Naoki_Halo.blend berisi contoh gerak di NLA Editor. Tekan Spasi untuk memutar frame 1–120 pada 24 fps. Frame 121 menyimpan sambungan ke awal. Nonaktifkan trek Sapaan sebelum mencoba pose lain di file contoh.

## Kontrol

Pilih ARM_Naoki di Pose Mode. Aktifkan Show Overlays untuk menampilkan kontrol. Gunakan G untuk menggeser dan R untuk memutar. Nama .L dan .R mengikuti sisi tubuh Naoki.

- Root menggeser seluruh karakter. Hips mengatur tumpuan dan kedalaman jongkok. Putar Spine, Chest, Neck dan Head untuk mengarahkan tubuh.
- Geser IK_Foot.L atau IK_Foot.R untuk melangkah. Putar kontrol yang sama untuk mengangkat ujung kaki. Pole_Knee mengatur arah lutut.
- Lengan memakai FK secara bawaan. Putar Shoulder, UpperArm, Forearm dan Hand. Jari mengikuti telapak.
- Untuk menjangkau benda, tampilkan koleksi tulang 04 • Tangan IK. Pilih IK_Hand pada sisi yang diinginkan, ubah properti IK dari 0 menjadi 1 di Bone Properties → Custom Properties, lalu geser kontrol. Atur Pole_Elbow untuk mengarahkan siku. Pindah dari pose netral atau sejajarkan target sebelum beralih.
- Geser Gaze secara horizontal atau vertikal untuk mengarahkan mata. Geser Brow.L dan Brow.R naik turun. Pilih Head dan atur Blink.L, Blink.R serta Jaw Open di Custom Properties dari 0 sampai 1.

## Pose dan tampilan

Di Asset Browser, pilih Current File dan cari Naoki. Pilih semua kontrol dengan A lalu terapkan pose. Tampilkan koleksi 04 juga saat menggunakan Meraih atau mereset IK. Pose Netral mengembalikan nilai awal.

Tekan Numpad 0 untuk keluar dari kamera. Kamera Depan, Tiga perempat dan Samping tersedia di Scene Properties. Gunakan F12 untuk melihat hasil akhir Cycles. Sembunyikan koleksi Studio jika karakter dipakai di adegan lain dengan kamera dan bayangan tersendiri.

Skala induk Naoki mengikuti profil 0,68. Tekstur kaus dan popok dari ilustrasi badan_depan sudah dikemas di dalam file. Rambut, mata dan kulit memakai material Blender.
