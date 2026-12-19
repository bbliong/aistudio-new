# Panduan Akting: Membuat Karakter Kucing (Popo dkk.) Mengikuti Referensi Ekspresi

Katalog `references/bluey-reference/expressions/` kini punya tiga lapis data per
pin: **ekspresi wajah** (`expr`), **gesture tangan & kaki** (`gesture`), dan
**scene/latar** (`scene`). Panduan ini menjelaskan cara memutar katalog itu
menjadi akting di `rig-gambar/scenes/*.json` agar Popo, Ido, Bingo, dan teman-
temannya berakting "enak" ala Bluey.

## 1. Alur kerja per shot

1. **Tulis beat sheet** dari transkrip/dialog (wajib menurut `AGENTS.md`):
   `| Cut | Timecode | Latar | Framing | Cast & depth | Blocking | Trigger | Micro-ekspresi | Props |`
2. **Cari referensi** di contact sheet (`index.html`): pilih 1–2 pin per beat
   yang wajah + gesturnya paling mendekati maksud adegan. Catat nomor pin di
   kolom *Micro-ekspresi* beat sheet, mis. `ref: #21 (marah, tangan menyilang)`.
3. **Petakan ke preset studio** memakai tabel di bawah.
4. **Petakan latar** ke background produksi (`shared/backgrounds/`) + setting
   kompositing (aturan cel-multiply & topLight dari `AGENTS.md` §3).
5. **Uji**: `npm run studio` → play scene dengan audio, lalu Contact Sheet
   (`qaFrames`) dan bandingkan frame-nya dengan pin referensi.

## 2. Ekspresi wajah → preset studio

`acting.brows` mengikuti `BROW_MOOD_PRESETS` (`engine/acting.js`), sprite tubuh
lewat jadwal `expressions: [[t, "torso_*"]]` di `rig-gambar/scenes/*.json`.

| Kategori pin | Brows preset | Torso sprite | Catatan akting |
| --- | --- | --- | --- |
| Kaget / Terkejut | `surprised` | `torso_talk` (mulut O) + 2-frame turn-blink | Ditemani `alert_look`; jaga mata tetap membelalak 2–3 frame lalu melebar |
| Marah | `angry` | `torso_smile` dengan brow `angry` + `torso_worried` bolak-balik untuk getar | `chest_tuck` → `open_explain` kontras postur |
| Sedih | `sad` | `torso_sad` | Hanya bila storyboard memang sedih; biasakan `worried` |
| Menangis | `sad` | `torso_crying` | Air mata hanya saat teks meminta |
| Khawatir / cemas | `worried` | `torso_worried` | Telinga tetap berdiri, tatapan hidup — default keraguan |
| Bingung | `curious` / `surprised` | `torso_talk` | `point_gesture` ke arah sumber kebingungan |
| Menyeringai / smug | `smug` / `cheeky` | `torso_grin_ee` | Sensitif; gunakan untuk beat nakal singkat |
| Tersenyum / Gembira | `happy` / `warm` | `torso_smile` | Squint pipi ala Bluey pada beat hangat |
| Tertawa | `laugh` | `torso_laugh` | Ditemani `warm_laugh` + bounce hip kecil |
| Membela-belah (please face) | `shy` | `torso_smile` + mata besar | `lean_in` pelan ke arah lawan; jangan lebih dari 1,5 detik |
| Bosan / datar | `relaxed` | `torso_halfblink` | Kombinasikan `weight_shift` agar tidak kaku |
| Mulut menganga (dentist/teriak) | `surprised` | `torso_talk` | Untuk teriak pakai `angry` + torso terbuka |
| Mengantuk | `relaxed` | `torso_blink` | `desk_hunch` / `tumble_flop` untuk rebahan |
| Ekspresi lucu (meme) | bebas | sesuai beat | Bahan pause-frame; pakai maksimal 1× per scene |
| Netral | `neutral` | `torso_front` | Idle bernapas: `weight_shift` tiap ~4 s |

Aturan mikro dari `AGENTS.md` tetap berlaku: `eyeLeadSec: 0.10` (mata mendahului
mulut), `gaze` mengarah ke lawan bicara (`target: "actor:<id>"`) atau ke prop
(`point: [x, y]`), dan postur berkontras (`desk_hunch` → `chest_tuck` /
`open_explain`) supaya torso tidak kaku.

## 3. Gesture tangan & kaki → trigger choreography

Gesture pada kolom 🖐 dipetakan ke `acting.triggers` yang sudah ada:

| Gesture pin | Trigger | Kombinasi |
| --- | --- | --- |
| Tangan menyilang di dada | `chest_tuck` | Setelah `weight_shift`, jangan saat berjalan |
| Tangan di dagu / berpikir | `desk_hunch` | + `gaze` ke atas-samping |
| Menunjuk | `point_gesture` | Arah `gaze`/`point` ke target |
| Membungkuk / malas | `desk_hunch` → `chest_tuck` | Transisi di 1 akcent dialog |
| Terkejut melompat | `hop_settle` | Mendarat di beat, bukan di tengah kata |
| Menulis/menggenggam | `write_stroke` | Kombinasi `deskHoldTurn` |
| Duduk menyilang / berbaring | `choreography.lounges` 6-tuple | Acrobatic masuk sofa pakai `sofa_vault`/`sofa_climb` |
| Berdiri menghadap | turnaround di keyframe `view` | Belok hanya pada pivot kaki tertanam (0,18–0,24 s) |
| Tangan terangkat (ikhtiar) | `open_explain` | Bagus untuk "memohon" |

## 4. Scene → background & komposit

Kolom 🏠 memandu pemilihan latar produksi:

| Latar pin | Background produksi | Kompositing kunci |
| --- | --- | --- |
| Ruang tamu / sofa | `shared/backgrounds/living_room.jpg` | `celMultiplyShadow` hangat mahogany, `topLightAlpha` 0.12–0.14 |
| Kamar / tidur | Latarnya belum ada → buat dari palet Bluey (lihat §5) | `sceneGlowAlpha` 0.06–0.08 untuk malam |
| Dapur / meja makan | `shot07_garden_lunch.png` (meja) atau ilustrasi baru | Bayangan kontak per-kaki `footShadowAlpha` 0.28 |
| Halaman / taman | `shot07_garden_lunch.png` | Cahaya matahari atas + `floorBounceAlpha` 0.17 |
| Latar polos (stiker) | Tidak dipakai untuk scene produksi | — |

Aturan integrasi wajib (§3 `AGENTS.md`): foreground 55–68% tinggi frame dengan
kaki menapak lantai, filter film pastel `contrast 0.94–0.96`,
`saturation 0.95–0.98`, `brightness 1.01–1.03`, `sepia 0.03–0.05`,
`edgeSoftnessPx 0.25–0.35`.

## 5. Latar yang belum ada di `shared/backgrounds`

Katalog pin menampilkan latar yang belum dimiliki repo (kamar tidur, klinik,
dalam mobil, auditorium). Dua jalan:

1. **Buat background baru** dari referensi pin yang cocok — ilustrasi flat ala
   Bluey, palet pastel, garis tebal sederhana, simpan di `shared/backgrounds/`,
   lalu update `rig-gambar/scenes/index.json` lewat `npm run sync:scenes`.
2. **Cut scene dulu**: mulai dari latar yang sudah ada (living room, garden)
   dan cukup petakan ekspresi+gestur; tambah latar saat storyboard menuntut.

## 6. Contoh penerapan cepat (Popo marah, tangan menyilang)

```jsonc
{
  "actors": [{
    "id": "popo",
    "character": "characters/popo/character-full.json",
    "depth": "front",
    "start": 0, "end": 6,
    "path": { "mode": "keyframes", "keyframes": [
      { "t": 0.0, "x": 640, "y": 960, "scale": 1.25, "view": "right" },
      { "t": 5.6, "x": 900, "y": 960, "scale": 1.25, "view": "right" }
    ]},
    "choreography": { "preset": "custom", "runs": [[1.0, 0.3, 4.4, 5.0]] },
    "expressions": [[0.8, "torso_smile"], [2.4, "torso_worried"], [3.6, "torso_smile"]],
    "acting": {
      "enabled": true, "eyeLeadSec": 0.10,
      "brows": [[0.8, "neutral"], [2.4, "angry"], [4.2, "smug"]],
      "gaze": [{ "t": 2.4, "target": "actor:bambang" }],
      "triggers": [
        { "t": 2.4, "kind": "chest_tuck" },
        { "t": 4.0, "kind": "open_explain" }
      ]
    }
  }]
}
```

Ref. pin #21 (marah, tangan menyilang): alis `angry` di 2,4 s, badan menutup
(`chest_tuck`), lalu terbuka menjelaskan — persis pola "marah → menjelaskan".

## 7. Gudang istilah agar akting terasa Bluey

- Ekspresi datang dari **mata + alis dulu**, mulut kemudian (eye lead).
- Satu beat = satu emosi; hindari dua emosi bertabrakan dalam 0,5 detik.
- Beat diam pun harus bernapas: `weight_shift`, kedipan, lirikan.
- Referensi pin dipakai sebagai **target terlihat**, bukan fotokopi: bentuknya
  dijumlahkan ke kalibrasi tubuh Popo (proportionOverrides per-actor, bukan
  mengubah pack bersama).
