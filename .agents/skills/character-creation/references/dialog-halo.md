# Popo Master dan dialog kucing Halo

Jalankan dari root proyek. Baca AGENTS.md dan [handoff](../../../../blender/blender/docs/HANDOFF_POPO_DIALOG.md) sebelum memilih generator. Pertahankan hasil suntingan manual di luar folder keluaran yang akan ditulis ulang.

## Pilih sumber

- Untuk menyunting satu karakter, buka blender/characters/popo/Popo_Master.blend. Pilih ARM_Popo dan NLA Editor → Gerak Popo. Teks Panduan Popo memetakan 71 Action ke frame dan file asal. Total 4.388 frame pada 24 fps. Jangan hapus tujuh paket asal karena generator masih membuka adegan dengan properti dan karakter lain.
- Untuk memeriksa master tanpa menulis ulang, gunakan --check. Tanpa opsi itu generator mengganti master dari bicara/Popo_Bicara.blend dan tujuh paket. Periksa 38 tulang, 21 bentuk mulut termasuk Basis, strip dan slot, jalur kurva, tekstur terkemas dan awal, tengah QA serta akhir tiap Action.
- Untuk Popo sendiri dengan bintang, gunakan direct_popo.py dan [format solo](../../../../blender/characters/popo/sutradara/README.md). Untuk dua pemeran gunakan direct_dialog.py dan [format dialog](../../../../blender/characters/popo/dialog/README.md). Format naskah keduanya berbeda.

## Bangun salinan uji

```powershell
$bl = 'C:/Program Files/Blender Foundation/Blender 5.3/blender.exe'
$flags = @('-b','--factory-startup','--disable-autoexec','--python-exit-code','1')
& $bl @flags -P blender/tools/halo_cats/build_popo_master.py -- --check
& $bl @flags -P blender/tools/halo_cats/direct_popo.py -- --script blender/characters/popo/sutradara/naskah.json --out out/solo-qa --qa
& $bl @flags -P blender/tools/halo_cats/direct_dialog.py -- --script blender/characters/popo/dialog/naskah.json --out out/dialog-qa --qa --gpu
& $bl @flags -P blender/tools/halo_cats/build_extreme_expressions.py -- --build --check --render-qa --mp4 --gpu
```

## Arahkan akting

1. Susun per bagian siapa bicara, apa yang dipandang, kapan reaksi muncul, tumpuan tubuh, benda, dan kamera. Tetapkan partner di tingkat atas. Popo di kiri dan satu partner di kanan. Periksa skala dari gerak.json milik partner. Untuk mengganti partner sesuaikan juga speaker, panggilan nama dan subtitle.
2. Gunakan dialog_plan.schedule untuk menjadwalkan bagian. Pilih action soloClean untuk dialog. Baris aksi saja dapat memakai nomor 1–71 atau nama AN_Popo_*. Selain dorongan pertama, potongan aksi memakai adegan sumber dengan pemain dan kamera aslinya. Aksi yang berpindah jauh berisiko keluar dari bingkai saat dipakai sebagai gestur.
3. Periksa `dialog_acting.acting` dan `dialog_acting.extreme_acting` sebelum mengubah pose rig. Tatapan harus bergerak dulu, lalu kepala. Respons pendengar tertunda lima frame. Arahkan alis asimetris, gerak telinga dan kelopak sesuai maksud. Periksa peralihan masuk dan keluar gestur pada delapan frame di tiap sisi. Gunakan `emotion` (`warm`, `alert`, `worried`, `surprise`, `curious`, `joy`, serta 5 emosi ekstrem `laugh`, `cry`, `angry`, `fear`, `shy`) untuk menimpa tebakan aturan kata. Untuk emosi ekstrem, uji 3 fase (*Sebelum → Puncak → Pulih*) lewat `build_extreme_expressions.py` sambil menjaga heterokromia mata Cupi (`03 • Cupi .L/R`). Gunakan shot `wide` untuk posisi dan kontak, `medium` untuk ekspresi (framing medium otomatis menjaga lawan bicara di luar tepi frame).
4. Untuk cue dorong bola pertama, atur radius 0.22–0.30 dan reach 0.46–0.54 pada naskah. Periksa kedua Hand terhadap IK_Hand pada frame lokal 9–16, posisi bola relatif ke pergelangan, lalu pelepasan di 17. Pastikan bola tidak berpindah tiba-tiba setelah cut.
5. Opsional, tambahkan audio berupa WAV PCM 16-bit mono atau stereo relatif terhadap naskah untuk setiap kalimat. Gunakan teks yang sama dengan suara. Amplitudo mengatur bukaan, ejaan mengatur viseme. Uji jeda, awal bunyi, akhir kalimat dan mulut pendengar. Jangan menyertakan rekaman pribadi dalam commit tanpa persetujuan.

## Verifikasi

Buka ulang hasil di Blender 5.3 dengan Load UI aktif. Pastikan workspace.sequencer_scene menunjuk Putar Dialog dan panel memakai SEQUENCER_PREVIEW. Mode PREVIEW yang dibuat headless pernah membuka layar hitam. Tekan Space, periksa potongan dan subtitle. Gunakan F12 untuk warna akhir. Edit karakter di scene Percakapan.

Opsi --qa menghasilkan gambar per bagian. Untuk film, render Putar Dialog melalui Render Animation pada 24 fps. Jika ada audio, gunakan FFmpeg Video, MPEG-4, H.264 dan AAC. Periksa durasi, sinkronisasi dan trek audio pada file akhir. Perbarui video, timeline.json dan gambar QA dari versi adegan yang sama. Uji halaman Three.js lewat Vite sesuai README dialog.
