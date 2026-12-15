# Popo menari

[Tonton animasi 8 detik](Popo_Bluey_Expressive.mp4) atau [buka di Blender](Popo_Bluey_Expressive.blend). Video tanpa suara ini dirender pada 900 × 900 piksel dan 24 fps. Tekan Space di Blender untuk memutarnya.

## Isi

- `Popo_Bluey_Expressive.blend` memutar action `AN_Popo_Bluey_Expressive` di NLA selama 8 detik pada 24 fps. Frame 1–192 diputar di tempat. Frame 193 mengulang pose awal untuk menutup siklus.
- `Body.png`, `Body_Outline.png`, `Popo_Eye.png`, dan `eye_outline.png` adalah salinan tekstur dari paket Popo bermata putih dan pupil hitam.
- [Lembar pose](Gerakan.png) menampilkan 36 frame yang disusun dari kiri ke kanan.

## Koreografi

| Frame | Gerakan Popo |
| --- | --- |
| 1–17 | Pupil melirik dulu, lalu kepala menoleh dan lutut menekuk. |
| 18–61 | Popo menendang bergantian. Kedua kaki menapak di antara tendangan. |
| 62–77 | Popo menunjuk dengan satu kaki terangkat, lalu melirik ke arah sebaliknya. |
| 78–112 | Popo mengangkat satu alis dan satu tangan, menunduk ke arah kepalan yang bertemu, lalu tertawa dan membuka tangan. |
| 113–140 | Popo menarik badan ke arah berlawanan, melompat, berputar sekali dan mendarat. |
| 141–166 | Tangan dan kaki membuka saat melompat. Lutut menekuk untuk meredam pendaratan. |
| 167–192 | Popo melambaikan tangan kanan sambil tersenyum, lalu kembali ke pose awal. |

Gerak mengikuti beberapa bagian dari `Yoga_Ball_Full_Episode_Bluey-vAdXLDVkjVA-potong.webm`. Acuannya ialah pergantian tumpuan pada detik 1,4–3,2, reaksi Bingo pada detik 16,3–17,9, dan putaran serta pose terbuka Bluey pada detik 21,35–22,73. Timing dan pendaratan disusun khusus untuk Popo.

Untuk mengubah keyframe, pilih strip pada track NLA `Popo • Ekspresi` dan masuk ke Tweak Mode. `Root` mengatur tinggi lompatan dan putaran 360° di tempat. `Hips` menggeser tumpuan dan `IK_Foot.L/R` mengatur langkah. Pindahkan kontrol `Gaze` pada sumbu lokal X dan Y untuk mengarahkan pupil. Ekor mengikuti pinggul dengan jeda bertahap sampai ujung.

## Tangan

![Menunjuk, mempertemukan kepalan dan melambai](Tangan.png)

Di Pose Mode, pilih `Hand.L` atau `Hand.R` pada `ARM_Popo`. Buka Bone Properties → Custom Properties. Setiap sisi memiliki empat penggeser dengan rentang 0–1. Semua bernilai 0 untuk pose santai. Pilih satu penggeser dan tekan I di atasnya untuk menyimpan keyframe saat mengedit action. Jika jumlahnya melebihi 1, driver menormalkan campurannya.

| Kontrol | Contoh |
| --- | --- |
| `Tunjuk` | Telunjuk kiri terulur pada frame 68. |
| `Kepal` | Jari melipat dan ibu jari mendekat pada frame 95–102. |
| `Buka` | Jari merenggang saat melompat pada frame 151 dan melambai pada frame 174–183. |
| `Genggam` | Telapak melengkung sebagian pada frame 79 dan 163. |

Tiga jari dan ibu jari menyatu dengan mesh `SM_Lengan.L/R`. Bentuknya mengikuti shape key per gestur. Untuk memutar pergelangan saat tangan bebas, gunakan `Hand.L/R`. Untuk menahan posisi, naikkan properti `IK` pada `IK_Hand.L/R` ke 1, lalu pindahkan dan putar kontrol tersebut. `Pole_Elbow.L/R` menentukan arah tekukan siku. Pada frame 95–102, kedua target mengikuti dada lewat keyframe. Jika pose dada diubah, sesuaikan target pada rentang tersebut.

## Kelopak senyum

Di Pose Mode, pilih tulang `Head` pada `ARM_Popo`. Buka Bone Properties → Custom Properties → `Kelopak Senyum`. Gunakan Material Preview atau Rendered untuk melihat kelopak. Nilai 0 memperlihatkan mata biasa, 0,5 menutup sebagian, dan 1 menutup penuh. Kelopak persik mengikuti bentuk oval dengan garis lengkung di tengah. Kedipan cepat juga memakai kelopak ini. `Blink.L` dan `Blink.R` mengatur sipitan asimetris saat Popo melirik.

Popo memejamkan mata saat tertawa pada frame 98–108 dan saat tersenyum pada frame 174–181.

![Senyum pada frame 177 dan tawa pada frame 101](Kelopak-Senyum.png)

## Pembuatan dan uji

Dari root proyek, jalankan Blender 5.3 dengan file sumber `characters/popo/halo-mata-hitam/Popo_Halo.blend`, skrip `tools/halo_cats/bluey_popo_motion.py` dan argumen `-- <tujuan.blend>`. Salin dulu empat tekstur ke folder tujuan baru. Opsi `--block` sebelum nama tujuan menghasilkan pose bertahap. Modul `tools/halo_cats/popo_dance.py` menyimpan koreografi.

Modul `tools/halo_cats/popo_paws.py` membentuk jari, membuat kontrol dan mengatur kontak tangan. Untuk memeriksa hasil, buka file keluaran lewat Blender dengan skrip `tools/halo_cats/render_bluey_popo.py` dan argumen `-- --check <folder>`. Ganti `--check` dengan `--movie` untuk merender seluruh urutan PNG, atau hilangkan opsi tersebut untuk 36 frame tinjauan. Enkode frame 001–192 pada 24 fps.
