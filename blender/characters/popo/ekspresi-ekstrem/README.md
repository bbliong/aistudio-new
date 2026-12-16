# Uji Ekspresi Ekstrem — 5 Emosi × 3 Fase (Sebelum → Puncak → Pulih)

Paket demo & QA ekspresi ekstrem per emosi dan per karakter Halo (lanjutan `docs/HANDOFF_POPO_DIALOG.md`).

- **5 Emosi Ekstrem:** `Tertawa Lepas` (`laugh`), `Menangis` (`cry`), `Marah` (`angry`), `Takut` (`fear`), `Malu` (`shy`).
- **3 Fase Akting per Emosi (`54f` = `2,25s` @ `24 fps`):**
  1. **Sebelum (`F1–14`)** — antisipasi / tatapan pendahulu sebelum ledakan emosi.
  2. **Puncak (`F15–38`)** — pose wajah, telinga, alis, kelopak, tangan IK, mulut (`Laugh`/`Quiver`/`Snarl`/`Mouth O`/`Smirk.L`), & aksen 2D penuh.
  3. **Pulih (`F39–54`)** — kedip pemulihan & settle kembali ke ekspresi tenang.
- **4 Pemeran Uji Visual:** `Popo` (`0,70`), `Cupi` (`0,96` — **heterokromia biru/putih-krem terjaga penuh**), `Bambang` (`1,18`), dan `Ido` (`0,70` — bulu gelap). Validasi skema kontrol mencakup seluruh **11 kucing Halo**.

## Berkas Paket
- `Ekspresi_Ekstrem.blend` — 4 rig kucing Halo pada 4 bay terpisah (`F1–270`, 4 kamera `Kamera_Popo/Cupi/Bambang/Ido`).
- `Sebelum_Puncak_Pulih_Popo.png` — Lembar `5×3` fase `Sebelum | Puncak | Pulih` untuk Popo.
- `Sebelum_Puncak_Pulih_Cupi.png` — Lembar `5×3` fase `Sebelum | Puncak | Pulih` untuk Cupi (verifikasi heterokromia).
- `Ringkas.png` — Matriks `4×5` puncak seluruh 4 karakter × 5 emosi ekstrem.
- `Ekspresi_Ekstrem.mp4` — Video demo 24 fps H.264 (`720×540`) berlabel karakter, emosi, & fase.
- `ekspresi.json` — Metadata terstruktur emosi, fase, pemeran, dan frame QA.

## Perintah Rebuild & Verifikasi
```powershell
$bl = 'C:/Program Files/Blender Foundation/Blender 5.3/blender.exe'
$flags = @('-b','--factory-startup','--disable-autoexec','--python-exit-code','1')
& $bl @flags -P tools/halo_cats/build_extreme_expressions.py -- --build --check --render-qa --mp4 --gpu
```
