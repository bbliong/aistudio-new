# Popo dan bintang

Buka Popo_Naskah.blend dan tekan Space. Penanda di Timeline menunjukkan awal dialog. Action aktif pada ARM_Popo berisi hasil per frame. NLA pustaka master dinonaktifkan dalam salinan ini. Tidak ada audio.

Edit naskah.json lalu jalankan dari root proyek dengan Blender 5.3. Gunakan folder keluaran lain untuk melindungi edit manual.

```powershell
& 'C:/Program Files/Blender Foundation/Blender 5.3/blender.exe' -b --factory-startup --disable-autoexec --python-exit-code 1 -P tools/halo_cats/direct_popo.py -- --script characters/popo/sutradara/naskah.json --out out/adegan-baru --qa
```

Setiap baris menerima text atau pause dalam detik. Isi action untuk memilih diam, garuk, bicara, mohon, jelas, lompat, ambil atau taruh. Kata kunci Indonesia dan tanda baca memberi pilihan awal. Jeda 2,5 detik atau lebih memicu garukan. Saat memegang bintang, pilih bicara, diam atau taruh. Periksa timeline.json untuk hasil pemetaan dan status tangan sebelum tiap bagian.

Posisi pusat bintang di lantai memakai koordinat rig lokal x dari -0.79 sampai -0.64 dan y dari -0.61 sampai -0.51. Skala size dari 0.8 sampai 1.15. Jalankan ulang setelah mengubah angka. Pemeriksaan mengukur jarak pergelangan terhadap titik genggam, tanpa simulasi benturan jari. Gerak mulut mengikuti perkiraan huruf. Opsi --qa merender satu PNG per bagian.
