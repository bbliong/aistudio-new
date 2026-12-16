# Handoff Popo dan dialog Halo · 16 Desember 2026

Branch feature/shorts-pipeline. Lanjutkan dari [panduan generator dan QA](../.agents/skills/character-creation/references/dialog-halo.md). Baca juga [riwayat pustaka gerak](HANDOFF_POPO_MOTION_AND_3D2D.md).

## Buka hasil terakhir

| Kebutuhan | File dan cara pakai |
| --- | --- |
| Rig | [Popo Master](../characters/popo/Popo_Master.blend) dengan 71 Action dari tujuh paket, 38 tulang dan 21 shape key mulut. Pilih Gerak Popo di NLA Editor. |
| Solo | [Popo Naskah](../characters/popo/sutradara/Popo_Naskah.blend) dan [naskah](../characters/popo/sutradara/naskah.json). Gerak spontan, mengambil dan meletakkan bintang. |
| Percakapan | [Popo dan Ido](../characters/popo/dialog/Popo_Ido.blend) dan [naskah](../characters/popo/dialog/naskah.json). Putar Dialog untuk playback, Percakapan untuk menyunting rig. |
| Tonton | [MP4](../characters/popo/dialog/Popo_Ido.mp4) berisi 265 frame pada 24 fps, 672×504, 11,04 detik dengan subtitle tanpa audio. [Lembar pose](../characters/popo/dialog/Ringkas.jpg). |
| Web | Jalankan npx vite --host 127.0.0.1 --port 5188 lalu buka [studio dialog](http://127.0.0.1:5188/characters/popo/dialog/). Pilih satu bagian dan geser intensitas atau sudut wajah. Panel Three.js memakai rig bicara Popo dan gestur pendek yang mendekati dialog. Kedua karakter tampil bersama dalam video. |

## Peta pekerjaan

- tools/halo_cats/build_popo_master.py menyusun master dari rig bicara dan tujuh paket asli. direct_popo.py dan popo_plan.py menangani naskah solo.
- dialog_plan.py membaca katalog Ido dan rentang lokal paket Popo. dialog_acting.py mengatur emosi, tatapan, respons dan amplitudo WAV. direct_dialog.py membangun rig, kamera, kontak bola, subtitle, suara dan Sequencer. Hasil penjadwalan ada di [timeline](../characters/popo/dialog/timeline.json).
- Pilihan emosi memakai kata, tanda baca dan konteks pertanyaan sebelumnya. Transisi antarpose dialog memakai bobot bertahap. Potongan sumber lainnya masih memakai cut langsung. Ada 25 pilihan solo dan 46 gerak dengan ketergantungan. Dorongan bola pertama memakai dua rig aktif.
- Popo menjadi pemeran utama. Satu dari sepuluh kucing lain dapat menjadi pasangan dalam setiap pembuatan dialog. Semua pasangan telah melalui uji pembuatan singkat. Peninjauan visual lengkap diprioritaskan untuk Popo–Ido.
- WAV contoh sintetis di characters/popo/bicara/contoh.wav hanya untuk menguji input. Uji terpisah memeriksa 170 frame audio, 105 frame hening dan kemasan suara di Blender. Belum ada rekaman asli untuk lima kalimat demo.

## Pemeriksaan dan pekerjaan berikutnya

1. Periksa tatapan di frame 1–38, respons Ido 39–75, penjelasan Popo 76–128, bola 129–168, giliran Ido 169–212 dan ajakan Popo 213–265. Posisi pergelangan terhadap bola diuji di 137–144. Periksa juga tepi frame medium karena sebagian lawan bicara bisa masuk dari samping.
2. Lanjutkan uji ekspresi ekstrem per emosi dan per karakter. Tertawa lepas, menangis, marah, takut dan malu belum menjadi rangkaian demo baru. Jaga ciri mata Cupi. Periksa pose sebelum, saat puncak dan saat pulih.
3. Untuk lip-sync akurat, tambahkan penanda fonem berbasis rekaman. Panel Three.js saat ini belum memainkan dua rig Blender secara langsung. Untuk menambahkannya, pertahankan kamera, mata, tangan, kontrol mulut dan kontak bola saat ekspor.
4. Jalankan python -B -m unittest discover -s test -p "test_*.py" dengan ffprobe pada PATH, npm test, npm run lint dan npm run build. Saat pengembangan, 34 tes Python, lint dan build lulus. Di workspace lokal 12 tes Node gagal karena referensi characters/bluey/character.json sedangkan aset dipindah ke characters/non-cats/bluey. Snapshot Git sebelumnya juga tidak memuat engine/sfx_plan.js yang dipakai tes Node. Periksa kedua kondisi pada checkout tujuan sebelum mengubah engine. Perubahan lokal engine, Shorts dan relokasi aset dikelola terpisah.
