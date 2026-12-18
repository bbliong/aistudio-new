# Progress Ido puppet

## Input dan pemulihan worktree

- 19 Des 2026, 00.10 WIB. Pengguna menyetujui proof lokal di branch `proof/ido-puppet` dari `13ddb83`. Tidak ada merge atau deploy live.
- GLB dan empat tekstur diterima di `.agent-handoff/incoming-ido/`. Audit GLB 881.552 byte menemukan 6.842 verteks, 10.000 segitiga, tanpa skin, bobot ataupun animasi. SHA-256 sumber tercantum di generator.
- Direktori Git induk hilang saat pengerjaan. Metadata dipulihkan dari clone parsial GitHub di commit dasar yang sama tanpa checkout berkas. Pointer lama disimpan lokal di `.agent-handoff/gitdir-original`. Worktree shorts tidak disentuh.

## Aset dan preview

- `shared/characters/ido/ido_puppet_showcase.glb` memakai permukaan badan, kepala, dan kuping GLB pengguna. Generator menyatukan batas UV, merapikan bekas lengan, memisahkan kaki dan ekor yang menyatu, lalu membuat bobot untuk pinggul, punggung, dada, kepala dan kuping. Lengan, jari, kaki, ekor, mata dan mulut memakai komponen Ido showcase.
- Warna bulu dan bercak dibuat ulang sebagai atlas datar sesuai Ido. Tekstur PBR terpisah tidak diperlukan. Rig 54 tulang, skala 0,70, dan 20 morph mulut mengikuti Ido. Semua 76 klip berasal dari `shared/animations/halo_clips_all.glb`. Aksi yang memerlukan properti atau partner tetap membutuhkan aset adegan tersebut.
- Untuk membangun ulang dari root, jalankan `python3 -B blender/tools/halo_cats/ido_puppet.py /path/to/ido.glb` dengan NumPy dan Pillow. GLB hasil sudah siap pakai tanpa unggahan asli.
- Jalankan `node rig-gambar/tools/serve.mjs --port 4197` dari root lalu buka `http://127.0.0.1:4197/?preview=ido-puppet`. Halaman biasa dan aset Ido lama tetap tersedia.
- QA awal menunjukkan mata terlalu menonjol saat menyamping dan label menutupi telinga saat lompat. Posisi mata, bulu mata, lebar bahu, dan label preview disesuaikan. Kamera wide dipakai untuk lompat.

## Verifikasi

- Blender lulus 61/61 termasuk rebuild dari unggahan, bobot skin dan kecocokan target 76 klip. Lint dan build rig-gambar lulus.
- Node lulus 58/65. Pembanding base 13ddb83 menghasilkan tujuh kegagalan yang sama (4, 59–64). Berkas popo_bicara.glb, shorts01_demo_balon.json dan test_retarget_bluey_intro.json hilang. Tiga assertion lain terkait DSP, dance_groove dan drink_sip. Tidak mengubah tes atau aset di luar tugas.
- Screenshot Chromium dari server lokal telah diperiksa. Hanya sampel visual yang ditinjau, bukan pemutaran lengkap 76 klip. Pada sudut menyamping mata jauh masih sedikit menonjol. Pose klip menunjuk diambil sebelum tangan terangkat.
- [Contact sheet](proof/contact-sheet.jpg) di `.agent-handoff/proof/contact-sheet.jpg`. Screenshot halaman utuh di `.agent-handoff/proof/` meliputi [menawarkan](proof/present.png), [mengayun](proof/sway.png), [persiapan menunjuk](proof/point.png), [lompat](proof/leap.png), [belakang](proof/back.png), dan [detail wajah](proof/close.png).
- Gerbang visual tetap berlaku. Tidak ada perubahan live. Branch tujuan hanya `proof/ido-puppet`.
