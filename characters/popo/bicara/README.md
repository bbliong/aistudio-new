# Popo bicara

[Bandingkan ekspresi](Popo_Ekspresi.mp4) · [Delapan emosi](Emosi.png) · [Video uji suara](Popo_Bicara.mp4) · [Rig Blender](Popo_Bicara.blend) · [Model web](popo_bicara.glb)

## Coba di komputer

Buka `out/mulut/Popo_Bicara.html` dari folder proyek. Jika file belum ada, jalankan `node tools/halo_cats/package_speech.mjs` dari root setelah memasang dependensi proyek. Alternatif saat Vite aktif, buka `/characters/popo/bicara/index.html`.

- Pilih **Otomatis** untuk melihat rangkaian emosi sesuai [gerakan terpilih](../studi-gerak/README.md). Pilih satu emosi untuk mempertahankannya. Matikan **Koordinasi wajah dan kepala** saat jeda untuk melihat perbedaan di frame yang sama.
- **Putar contoh** menggunakan [suara sintetis bahasa Inggris](contoh.wav) dari Microsoft Zira. Video perbandingan menggunakan klip 43 di kedua sisi. Sisi kanan menambahkan koordinasi emosi. Coba lihat reaksi kaget di sekitar detik ke-3.
- **Pilih audio** membaca dialog lokal yang formatnya didukung browser. Saat durasi audio lebih panjang, gerak tubuh terpilih berulang. **Ikuti audio** kembali ke rekaman terakhir.
- Buka **Kontrol mulut manual**. Pilih **Tertutup** lalu **Cemberut** atau **Seringai kiri** dengan intensitas 100% untuk memeriksa bentuk penuh. Gunakan **Putar** untuk melihat bibir bergetar. Pilih **Gerakan asli** dan **Ikuti emosi** untuk mengembalikan kendali mulut ke mode otomatis.
- Vokal A, I, U, E, O dan kelompok M/B/P, F/V, S/Z, L, T/D tersedia secara manual. Mode audio memperkirakan bukaan, lebar dan kebulatan mulut dari energi dan spektrum suara. Mode ini tidak mengenali fonem secara persis. Gunakan satu suara tanpa musik untuk hasil terbaik.

## Atur waktu reaksi

[ekspresi.json](ekspresi.json) menyimpan pasangan waktu dalam detik dan nama emosi. Waktu dihitung dari awal setiap klip. Urutan `contoh` mengikuti suara demo. Untuk rekaman sendiri, pemutar memakai urutan gerakan terpilih dan menambahkan aksen pada awal bunyi. Pilih emosi sesuai isi kalimat karena pemutar tidak menafsirkan makna dialog.

Di Three.js, [pengatur ekspresi](../../../engine/popo_expression.js) menggerakkan tatapan lebih dulu, kemudian alis, mulut, kepala dan telinga. [Kontrol rig](../../../engine/popo_face_rig.js) mengembalikan pose sebelum mengevaluasi frame berikutnya. Penambahan ini khusus Popo di pemutar Three.js. Animasi dasar di GLB dan Blender tetap utuh.

## Sunting di Blender

Pada `ARM_Popo`, pilih tulang `Head` di Pose Mode. Atur properti **Mulut Manual** ke 1 agar gerak `Jaw Open` dari Action berhenti mengendalikan rahang. Pilih objek `SM_Rongga mulut` di Object Mode, lalu **Object Data Properties → Shape Keys**. Aktifkan satu bentuk atau campur beberapa bentuk dengan jumlah bobot maksimal 1. Atur kembali semua nilai manual ke 0 sebelum mengembalikan **Mulut Manual** ke 0. Getaran bibir dibuat dengan pergantian `Quiver` dan `Frown` di Three.js.

Garis bibir, gigi, rongga dan lidah berada pada satu mesh yang mengikuti permukaan kepala. Acuan visual dari klip 43 pada sekitar 3,0, 3,7 dan 7,0 detik menunjukkan perubahan lebar mulut, gigi, lidah dan bibir membulat. Label vokal dan konsonan merupakan desain untuk rig Popo.

## Integrasi

Gunakan `stage.loadCharacter("/characters/popo/bicara/popo_bicara.json")` dengan `createThree2DStage`. Contoh penggunaan kontrol yang tetap mengikuti mata dan gerak tubuh asli ada di [player.js](player.js).

```js
stage.setMouth({ viseme: "O", mood: "Smile", intensity: 0.35 })
stage.setMouth(null) // Pulihkan rahang dari timeline
```

Untuk membangun ulang dari salinan studi 406 frame, simpan suntingan manual terpisah lebih dulu. Generator mengganti berkas Blend, GLB dan JSON di folder ini. MP4 adalah rekaman pratinjau terpisah.

```powershell
& 'C:/Program Files/Blender Foundation/Blender 5.3/blender.exe' -b --factory-startup --disable-autoexec --python-exit-code 1 -P tools/halo_cats/build_popo_speech.py
node tools/halo_cats/package_speech.mjs
```
