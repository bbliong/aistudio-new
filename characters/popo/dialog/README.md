# Percakapan Popo dan Ido

Buka Popo_Ido.blend di Blender 5.3. Pilih scene **Putar Dialog** dan tekan Space. Gunakan F12 untuk memeriksa hasil render satu frame. Scene **Percakapan** berisi kedua karakter dengan Action per rig dan animasi bentuk mulut. Pilih scene lain untuk mengedit potongan properti. Subtitle dan potongan final berada dalam Video Sequencer di Putar Dialog.

## Membuat versi baru

Ubah salinan naskah.json lalu jalankan dari root proyek. Gunakan folder keluaran berbeda untuk melindungi perubahan manual.

```powershell
& 'C:/Program Files/Blender Foundation/Blender 5.3/blender.exe' -b --factory-startup --disable-autoexec --python-exit-code 1 -P tools/halo_cats/direct_dialog.py -- --script characters/popo/dialog/naskah.json --out out/dialog-baru --qa
```

- Dialog memakai speaker popo atau ido dan text. Aturan kata Indonesia dan tanda baca memilih gestur. Gunakan kalimat singkat. Durasi mengikuti perkiraan 13 karakter per detik ditambah jeda. Tanpa audio, bentuk mulut mengikuti ejaan.
- Untuk memilih gestur pembicara sendiri, tambahkan action berupa nomor atau nama lengkap dari [katalog](../../ido/gerak-popo/gerak.json) dengan soloClean bernilai true. Gestur disesuaikan ke durasi dialog. Untuk gerakan berpindah tempat, gunakan potongan terpisah agar karakter tidak saling bertabrakan.
- Baris tanpa dialog selain dorongan bola pertama, misalnya `{"action":48}`, memakai adegan Blender asli lengkap dengan kamera, properti dan pemeran asal. Semua nomor 1 sampai 71 tersedia. Potongan memakai cut langsung. Posisi, ukuran, pemeran dan benda mengikuti file asal. Cek kesinambungan dengan adegan sebelum dan sesudahnya.
- Alternatif singkat `{"cue":"dorong bola"}`. Lihat daftar CUES di [dialog_plan.py](../../../tools/halo_cats/dialog_plan.py). Untuk memutar seluruh katalog, buat naskah dari PowerShell.

```powershell
python -c "import json;json.dump({'lines':[dict(action=i) for i in range(1,72)]},open('out/semua.json','w'))"
```

Gunakan --script out/semua.json dan --out out/semua. Hilangkan --qa untuk melewati render PNG. timeline.json mencatat rentang hasil dan frame lokal sumber. Pertahankan Popo_Master.blend, paket Ido dan tujuh paket gerak sumber untuk membuat ulang proyek. Untuk demo bintang dengan posisi dinamis, gunakan [generator solo](../sutradara/README.md).

## Penyutradaraan dialog

- Popo berada di kiri. Tentukan partner di tingkat teratas JSON dengan salah satu dari ido, bambang, belang, bobol, cupi, ireng, pobi, pobo, poncat atau pontu. Sesuaikan setiap speaker dengan pasangan yang dipilih. Generator menulis Popo_<Partner>.blend dan timeline.json.
- Isi emotion per kalimat untuk menimpa tebakan aturan kata dan konteks pertanyaan sebelumnya. Pilihan meliputi warm, alert, worried, surprise, curious dan joy. Isi shot dengan wide atau medium untuk memilih kamera manual.
- Isi audio dengan jalur WAV PCM 16 bit relatif terhadap naskah. Misalnya tambahkan "audio":"../bicara/contoh.wav" pada satu kalimat untuk menguji amplitudo. Rekaman contoh sintetis berbahasa Inggris. Gunakan transkrip sesuai rekaman asli agar bentuk vokal sesuai. Durasi mengikuti audio, bukaan mulut mengikuti energi per frame, dan viseme mengikuti urutan teks. Sistem tidak mendeteksi waktu setiap fonem.
- Dorongan bola pertama (44) memakai dua karakter aktif di panggung yang sama. Atur radius 0.22–0.30 dan reach 0.46–0.54 pada tingkat teratas. Kontak telapak dikendalikan IK, gerak lepas mengikuti kurva perlambatan. Potongan aksi lainnya memakai pemain dan benda asli.
- Jalankan npx vite --host 127.0.0.1 --port 5188 dari root, lalu buka /characters/popo/dialog/ di server itu. Video demo mengikuti timeline.json. Rig Popo di Three.js memakai studi gestur terdekat dan aturan ekspresi, bukan hasil bake kedua rig. Jika mengganti naskah demo, render ulang MP4 dari scene Putar Dialog. Opsi --qa hanya merender PNG.
