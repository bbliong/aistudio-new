# Handoff Popo dan dialog Halo · 16 Desember 2026

Branch feature/shorts-pipeline. Lanjutkan dari [panduan generator dan QA](../.agents/skills/character-creation/references/dialog-halo.md). Baca juga [riwayat pustaka gerak](HANDOFF_POPO_MOTION_AND_3D2D.md).

## Buka hasil terakhir

| Kebutuhan | File dan cara pakai |
| --- | --- |
| Rig | [Popo.blend](../characters/popo/Popo.blend) (+ `<Nama>.blend` pada 10 kucing Halo lain & `naoki/Naoki.blend` — tepat 1 `.blend` master terbaru per karakter) dengan 71 Action, 38 tulang, dan 21 shape key mulut. Pilih Gerak Popo di NLA Editor. |
| Solo | [Popo Naskah](../scenes/sutradara/Popo_Naskah.blend) dan [naskah](../scenes/sutradara/naskah.json). Gerak spontan, mengambil dan meletakkan bintang. |
| Percakapan | [Popo dan Ido](../scenes/dialog/Popo_Ido.blend) dan [naskah](../scenes/dialog/naskah.json). Putar Dialog untuk playback, Percakapan untuk menyunting rig. |
| Tonton | [MP4](../scenes/dialog/Popo_Ido.mp4) berisi 265 frame pada 24 fps, 672×504, 11,04 detik dengan subtitle tanpa audio (framing medium bersih 0 intrusi tepi). [Lembar pose](../scenes/dialog/Ringkas.jpg). |
| Ekspresi Ekstrem | [Ekspresi_Ekstrem.blend](../scenes/ekspresi-ekstrem/Ekspresi_Ekstrem.blend), [MP4 27s](../scenes/ekspresi-ekstrem/Ekspresi_Ekstrem.mp4), [Matriks 4×5](../scenes/ekspresi-ekstrem/Ringkas.png), [Fase Popo](../scenes/ekspresi-ekstrem/Sebelum_Puncak_Pulih_Popo.png), dan [Fase Cupi (heterokromia)](../scenes/ekspresi-ekstrem/Sebelum_Puncak_Pulih_Cupi.png) — 5 emosi ekstrem (*tertawa lepas, menangis, marah, takut, malu*) × 3 fase (*Sebelum → Puncak → Pulih*). |
| Scene Library MP4 | [Scene_Library.mp4](../scenes/scene-library/Scene_Library.mp4) (`720×540`, 24 fps, 40,0s, badge framing/angle/sumbu 180° + subtitle) dan [subtitles.srt](../scenes/scene-library/subtitles.srt). |
| Web | Jalankan dari `rig-gambar/`: `npx vite --host 127.0.0.1 --port 5188` lalu buka [studio dialog](http://127.0.0.1:5188/blender/scenes/dialog/). Pilih satu bagian dan geser intensitas atau sudut wajah. Panel Three.js memakai rig bicara Popo dan gestur pendek yang mendekati dialog. Kedua karakter tampil bersama dalam video. |

## Peta pekerjaan

- tools/halo_cats/build_popo_master.py menyusun master dari rig bicara dan tujuh paket asli. direct_popo.py dan popo_plan.py menangani naskah solo.
- dialog_plan.py membaca katalog Ido (`blender/characters/ido/gerak.json`) dan rentang lokal paket di `blender/packs/`. dialog_acting.py mengatur emosi, tatapan, respons dan amplitudo WAV. direct_dialog.py membangun rig, kamera, kontak bola, subtitle, suara dan Sequencer. Hasil penjadwalan ada di [timeline](../scenes/dialog/timeline.json).
- Pilihan emosi memakai kata, tanda baca dan konteks pertanyaan sebelumnya. Transisi antarpose dialog memakai bobot bertahap. Potongan sumber lainnya masih memakai cut langsung. Ada 25 pilihan solo dan 46 gerak dengan ketergantungan. Dorongan bola pertama memakai dua rig aktif.
- Popo menjadi pemeran utama. Satu dari sepuluh kucing lain dapat menjadi pasangan dalam setiap pembuatan dialog. Semua pasangan telah melalui uji pembuatan singkat. Peninjauan visual lengkap diprioritaskan untuk Popo–Ido.
- WAV contoh sintetis di `blender/scenes/bicara/contoh.wav` hanya untuk menguji input. Uji terpisah memeriksa 170 frame audio, 105 frame hening dan kemasan suara di Blender. Belum ada rekaman asli untuk lima kalimat demo.

## Pemeriksaan dan pekerjaan berikutnya

1. ✅ **Audit & perbaikan Popo–Ido selesai:** Tatapan `1–265`, kontak pergelangan ke bola `137–144` (`ikErr = 0,0000`, jarak konstan `0,372–0,380`), dan tepi frame medium telah diverifikasi & diperbaiki di `tools/halo_cats/direct_dialog.py` (intrusi lawan bicara pada `S2/S3/S5` turun dari `3.296–6.580` menjadi **`0` verteks**). `Popo_Ido.blend`, `Popo_Ido.mp4`, `pose0..5.png`, dan `Ringkas.jpg` sudah dibangun ulang sinkron.
2. ✅ **Uji ekspresi ekstrem per emosi & per karakter selesai:** `tools/halo_cats/dialog_acting.py` (`EXTREME_EMOTIONS`, `extreme_phase`, `extreme_acting`), `direct_dialog.py`, dan `tools/halo_cats/build_extreme_expressions.py` kini mendukung 5 emosi ekstrem (`laugh` tertawa lepas, `cry` menangis + air mata 2D, `angry` marah + tanda marah 2D, `fear` takut, `shy` malu + blush ekstra) dengan 3 fase (*Sebelum → Puncak → Pulih*). Paket `characters/popo/ekspresi-ekstrem/` lolos `--check` (`20/20` uji 3 fase, `11/11` kucing Halo hadir, heterokromia Cupi `['03 • Cupi .L', '03 • Cupi .R']` terjaga penuh, `maxHandIK = 0,00006`) + tes `test/test_ekspresi_ekstrem.py` & `test/test_dialog_acting.py`.
3. **Pekerjaan berikutnya — Lip-sync fonem & Three.js dua rig:** Untuk lip-sync akurat, tambahkan penanda fonem berbasis rekaman. Panel Three.js saat ini belum memainkan dua rig Blender secara langsung; untuk menambahkannya, pertahankan kamera, mata, tangan, kontrol mulut, dan kontak bola saat ekspor (sekaligus sambungkan 5 emosi ekstrem & 10 kucing Halo ke web player).
4. **Verifikasi standar:** Jalankan `python -B -m unittest discover -s test -p "test_*.py"` (dengan `ffprobe` pada `PATH` untuk `test_video_bingo.py`), `node --test --test-name-pattern="Popo|three_2d_stage" test/engine.test.mjs`, `npm run lint`, dan `npm run build`. Catatan: di workspace lokal 12 tes Node lama gagal karena referensi `characters/bluey/character.json` yang sudah dipindah ke `characters/non-cats/bluey`.
