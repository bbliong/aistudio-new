# Kontrak karakter dan adegan v1.0

Berlaku untuk model baru, hasil impor FBX, GLB satu atau banyak skin, dan karakter dengan kontrol tambahan. Templat ini adalah spesifikasi pekerjaan berikutnya. Pemutar lama belum membaca profil. Istilah **wajib** berlaku saat mengajukan rilis untuk peran tertentu. Ambang numerik di bawah adalah usulan awal untuk dikalibrasi pada pilot, bukan hasil pengukuran saat ini.

## 1. Satu paket per karakter dan revisi

Salin [templat](profile.template.json) ke `production/candidates/<id>/<revision>/profile.json`. Gunakan nama relatif ke root repositori dengan pemisah `/`. ID kecil stabil, revisi seperti `r001`. Tidak ada path komputer pribadi, referensi ke folder sementara atau penimpaan paket yang sudah diserahkan.

| Kelompok | Isi yang harus diisi |
|---|---|
| Identitas | `characterId`, `variant`, `family` (misalnya `halo_cat`, `mixamo_multi` atau `custom`), `baselineSha256` dari roster, `revision`, `contractVersion`. Status produsen `draft` atau `candidate`. Keputusan integrasi disimpan terpisah oleh penerima. |
| Sumber | `source.blend`, SHA-256, versi Blender, perintah ekspor dari root. Sertakan sumber tekstur dan ketentuan penggunaan jika aset baru. Jika hanya ada GLB, catat batas kemampuan menyunting dan pekerjaan membuat master. |
| Model | `asset.glb` dan hash, meter per unit, sumbu depan/atas bertanda, tinggi netral dalam unit model, acuan rest pose. Bedakan ruang koordinat Blender, file dan panggung. Ukur sebelum mengalikan skala katalog. |
| Struktur | `skins[]` berisi `index, rootNode, jointCount, meshNodes, driver`. `visibility[]` berisi `node, defaultVisible, owner, states` untuk setiap mesh yang berganti. `joints` memetakan peran ke daftar `{skin,node,sourceName}`. Nomor indeks berasal dari file persis sesuai hash. |
| Kemampuan | `controls` memetakan makna ke daftar penggerak. `capabilities` memuat `{status,reason,fallback}` per kemampuan. Status `native`, `derived`, `missing` atau `not_applicable`. Fallback menyebut aksi konkret yang diuji. Kemampuan wajib yang hilang memblokir shot terkait. |
| Interaksi | `attachments` memetakan soket ke joint, offset lokal xyz dan quaternion xyzw. `contacts[]` menyebut titik telapak, kaki, lutut atau duduk beserta radius dan ruang koordinat. |
| Gerak | `libraries[]` memuat `id,path,sha256` termasuk pustaka internal bila ada. `clipIndex` menunjuk indeks klip, `presets` menunjuk koleksi pose yang diuji. `exceptions[]` berisi `id,reason,impact,owner,workaround`. |
| Bukti | `evidence` berisi lokasi gambar pembanding, video deformasi, akting dan metrik. Semua tautan harus bisa dibuka oleh penerima. Jangan menerima `REPLACE`, nilai kosong wajib, jalur keluar repo, ID ganda atau hash berubah. |

**Identitas kontrol.** Di GLB, cari node melalui indeks dan hierarki, cocokkan nama asli, lalu hubungkan ke objek keluaran loader. Simpan perbedaan titik, titik dua, nama hasil sanitasi dan duplikat. Jika kandidat lebih dari satu, tulis semua kandidat dalam laporan dan hentikan binding yang ambigu. Jangan memilih objek pertama berdasarkan nama pendek.

Contoh potongan profil untuk kelopak. Nomor node ilustratif, wajib diganti hasil audit. Dua mesh bisa harus bergerak bersama saat satu mata berkedip.

```json
{
  "controls": {
    "face.blink.L": [
      {"kind":"morph","node":12,"target":"Blink.L","range":[0,1],"gain":1},
      {"kind":"morph","node":15,"target":"Blink.L","range":[0,1],"gain":1}
    ]
  },
  "capabilities": {
    "face.blink.L":{"status":"native","reason":"Kelopak dan bulu mata terpisah","fallback":null}
  }
}
```

Gunakan `kind: joint` dengan `joint,axis,rangeRad` untuk putaran lokal terhadap pose istirahat. Untuk arah tatapan, hitung dari posisi mata ke target dunia, ubah ke ruang kepala, batasi lalu bagi antara mata, leher dan dada. Gunakan `kind: visibility` untuk pergantian mesh yang memang dirancang. Jangan menyimpulkan viseme, gerakan jari atau ekspresi hanya dari jumlah tulang.

## 2. Blender dan ekspor

1. **Audit tanpa merusak.** Buka salinan master dan GLB pembanding terpisah. Catat dimensi, pivot, arah, transform negatif, material, UV, normal, hierarki, rest pose, modifier, driver, penamaan, pengaruh tulang dan animasi. Tunjukkan overlay siluet dan render netral tanpa mengubah desain asli.
2. **Cari penyebab sebelum retopologi.** Jika cacat muncul hanya di pemutar, cek binding, visibilitas, clipping dan urutan animator terlebih dahulu. Jika terjadi di Blender, isolasi rotasi bahu, siku, pergelangan, panggul, lutut, pipi dan rahang. Perbaiki bobot bocor, sumbu sendi dan batas gerak. Gunakan corrective shape untuk lipatan khusus. Retopologi lokal hanya bila bentuk tetap runtuh. Simpan UV, tekstur, bobot dan seluruh shape key. Perubahan urutan vertex perlu pemindahan ulang setiap bentuk dan uji selisih. Jangan remesh massal.
3. **Pisahkan kontrol animator dan tulang deformasi.** Sediakan kontrol posisi global, pinggul, punggung, dada, kepala, arah mata, bahu, tangan, kaki, pole siku/lutut dan peralihan IK/FK yang mempertahankan pose. Tambahkan telinga dan rantai ekor untuk kucing. Model lain boleh punya jumlah anggota berbeda. Catat penopang nyata dan keterbatasan. Pertahankan volume dan siluet pada pose ekstrem.
4. **Wajah.** Buat pose netral, bahagia, jahil, heran, ragu, khawatir, sedih, lega, marah dan tertawa. Setiap pose punya versi ringan dan puncak, pose masuk, tahan, pulih, asimetri dan ruang untuk dialog. Pisahkan air mata dari rasa khawatir. Periksa mata terbuka, terpejam, menyipit, alis kiri/kanan, arah pandang, pipi, sudut mulut, rahang, gigi dan lidah sejauh desain mendukung. Tambahkan bentuk yang benar-benar dibutuhkan hasil uji.
5. **Dialog.** Untuk penutur, buktikan istirahat, bibir rapat M/B/P, A/I/U/E/O, dan konsonan yang dibutuhkan rekaman. Uji “Bobo mau main?” serta dialog pilot sambil tersenyum dan ragu. Tandai pengganti perkiraan bila belum tersedia. Mulut harus bisa menutup meski emosi aktif. Jangan menganggap semua bentuk mulut sebagai fonem.
6. **Ekspor.** Simpan master calon yang bisa diedit. Panggang hasil kendala yang diperlukan ke transform deformasi atau bobot morph bila tidak dikendalikan pemutar. Catat siapa pemilik tiap kontrol agar IK, gerak root dan ekspresi tidak diterapkan dua kali. Pertahankan material, tekstur, skin, inverse bind, nama target, satuan, durasi dan waktu sampel. Impor kembali ke berkas kosong dan bandingkan dengan master serta pemutar di waktu identik.

### Pemetaan dua keluarga awal

| Makna | Naoki Jahil | Halo Showcase |
|---|---|---|
| Berat dan postur | `mixamorig:Hips`, `Spine…Spine2`, `Neck`, `Head` pada skin terkait. Verifikasi binder tiap skin. | `Root`, `Hips`, `Spine`, `Chest`, `Head`. Jangan menggerakkan helper IK dan deform yang sama dua kali. |
| Lengan dan tangan | Rantai Shoulder → Arm → ForeArm → Hand, ibu jari dan jari tengah. Periksa batas genggam dan tunjuk dari mesh asli. | `Shoulder.L` → `UpperArm.L` → `Forearm.L` → `Hand.L` dan sisi kanan. Audit `Kepal/Buka/Tunjuk/Genggam` per sisi. |
| Mata | `EyeActive`, `LookLeft/Right/Up/Down`, kedip atas dan bawah, lid, kilau dan pupil. | `Gaze`, `Brow.L/R`, `Blink.L/R`, `Lid.L/R`, `Squint.L/R`. Uji bulu mata dan shader saat menoleh. |
| Mulut | `MouthActive/Open/Laugh/O/Snarl/Frown`, `SmileSmall` dan `Senyum`. Periksa bagaimana overlay wajah bekerja saat mesh berganti. | Audit rongga bicara, `Jaw Mid/Open`, `Mouth MBP`, vokal, senyum miring dan gemetar. |
| Khusus | Uji transisi Pose 0–8 dan seluruh 14 klip internal. Salah satu skin hilang atau wajah rangkap adalah penghalang rilis. | Uji `Ear.L/R`, ujung telinga dan `Tail.01–04` sebelum, selama dan setelah pergantian aksi. Jangan menonaktifkan semua ekspresi jika satu kanal opsional hilang. |

## 3. Gerak dan pemutar

**Indeks klip.** Satu entri per sumber, nama asli dan indeks. Simpan `id, library, sourceIndex, sourceName, duration, rig, tracks, mask, rootMode, loop, contactWindows, markers, status, reason`. Status `unreviewed`, `approved`, `repair` atau `incompatible`. Deteksi track kosong, waktu tidak berurutan, nilai tak hingga, pengulangan dan track tanpa target. Simpan hubungan dengan FBX sumber bila diketahui. Prioritas pilot adalah diam mendengar, memandang, melangkah, mengerem, berlutut, menawarkan, menyentuh, melepaskan, duduk dan pulih. Keyframe manual mengisi aksi yang belum ada.

**Retarget.** Cocokkan rest pose dan sumbu lokal, konversi delta rotasi ke basis tujuan, pertahankan panjang tulang tujuan. Skalakan perpindahan root menurut ukuran dan jarak langkah. Kunci kontak saat tumpuan, periksa kaki ketika berputar dan blend saat keluar. Pilih satu pemilik perpindahan, klip atau lintasan adegan. Klip manusia tidak otomatis cocok untuk kucing. Simpan mask per track dan laporan bagian yang dibuang.

**Data shot.** Setiap cut menyimpan ID, interval, framing, karakter, target tatapan, tujuan emosional, aksi, kunci postur, kurva, dialog dan penutur, gestur pendengar, titik kontak, perpindahan properti, audio, cahaya dan `qaFrames`. Gunakan detik lokal relatif awal cut, ubah ke waktu film sekali. Tidak ada percabangan nomor shot baru di mesin. Saat seek, bangun keadaan yang sama dengan playback termasuk status mahkota.

**Urutan evaluasi per sampel**

1. Mulai dari bind/rest dan aturan mesh aktif. Ambil postur dasar atau klip badan dengan transisi fase yang sesuai.
2. Terapkan lintasan, tumpuan, kontras pinggul–dada, kepala dan gestur terarah. Jaga kaki pada lantai selama interval tumpu. Rotasi berulang pada seluruh grup tidak digunakan untuk mengganti akting.
3. Selesaikan kontak tangan dengan sasaran dan batas siku. Saat perpindahan properti, pertahankan transform dunia pada frame alih, lalu ikat ke soket baru. Hindari siklus tangan mengikuti mahkota yang juga mengikuti tangan.
4. Hitung tatapan sebelum kepala bereaksi, awal uji 2–4 frame pada 30 fps. Campur ekspresi, kedip dan viseme per kanal. Prioritaskan penutupan bibir saat M/B/P. Ekspresi tidak boleh menimpa posisi kaki atau aksi tangan. Batasi nilai akhir ke rentang profil.
5. Gerakkan telinga, ujung ekor, jari dan pakaian mengikuti perubahan momentum. Tambahkan bayangan sesuai kontak. Sampling acak memakai seed stabil. Waktu reaksi berbeda per pendengar. Gunakan jeda yang disengaja.
6. Rekam sumber pose dan bobot aktif, node yang terlihat, kontak, target mata serta peringatan dalam mode inspeksi. Saat kanal wajib hilang, tampilkan karakter, versi, kanal dan aksi perbaikan. Hindari penggantian diam-diam ke model lain.

## 4. Pemeriksaan penerimaan

Definisikan H sebagai tinggi karakter netral dari telapak ke puncak kepala tanpa aksesori, pada skala panggung. Ukur di ruang dunia pada semua frame interval yang ditandai, relatif permukaan penopang bila bergerak. Catat nilai terburuk, nomor frame, versi dan screenshot. Batas berikut hanya untuk kontak yang disengaja.

| Uji | Target pilot |
|---|---|
| Binding | Semua kontrol wajib terpetakan, tidak ambigu, tanpa NaN, mesh salah atau track hilang pada klip yang disetujui. |
| Tumpuan | Pergeseran mendatar dari titik awal ≤ 1% H. Jarak vertikal telapak ke permukaan ≤ 0,5% H. Kecualikan fase angkat dan pivot yang ditandai. |
| Sentuhan | Jarak titik genggam ke soket ≤ 1% H pemegang. Lompatan posisi akibat ganti induk ≤ 0,5% H pada waktu yang sama. Cek rotasi dan penetrasi secara visual. |
| Ketahanan | Scrub maju, mundur dan ulangi 3 kali. Pose, visibilitas, properti dan mulut sama pada waktu sama. Tidak ada tangan lenyap, bahu terlipat, wajah ganda, putus sendi atau ekor menembus kursi saat diuji. |
| Dialog | Bandingkan bibir rapat dan aksen dengan cue audio. Target selisih ≤ 2 frame pada 30 fps. Tanpa rekaman hanya bisa lolos animatik. |
| Gambar | Periksa depan, tiga perempat, profil, dekat dan lebar, termasuk dua sisi setiap cut. Warna, tekstur, siluet, garis luar, kedalaman dan bayangan sesuai acuan. |
| Akting | Tes tanpa teks dan suara di [pilot](README.md). Periksa momen keputusan, kejelasan siluet, jeda dan reaksi pendengar pada kecepatan normal. |

Bila gagal, bedakan cacat master, ekspor, binding, klip, staging dan penyutradaraan. Laporkan contoh terkecil yang bisa diulang. Ukur ulang pada revisi berikutnya dengan kamera dan waktu yang sama.
