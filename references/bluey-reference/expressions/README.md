# Ekspresi Wajah Bluey — Katalog Referensi

Kumpulan 157 gambar ekspresi wajah Bluey (plus Bingo dan beberapa anggota
keluarga Heeler) untuk referensi akting wajah gaya Bluey di Puppet Studio:

- **16 gambar terkurasi** di folder ini — tiap emosi inti punya contoh bersih
  dan berlabel, dipilih dari pin Pinterest
  ["Bluey surprise face"](https://ch.pinterest.com/pin/997547386239391727/)
  yang diminta plus screenshot/render DeviantArt yang judulnya eksplisit.
- **141 pin panen massal** di subfolder `pins/` — hasil penyisiran 20 kata
  kunci emosi di Pinterest (shocked, surprised, angry, sad, crying, scared,
  nervous, grumpy, excited, happy, unimpressed, bored, laughing, grin, smirk,
  confused, sleepy, dll). Sumber tiap pin ada di `pins/manifest.json` /
  `pins/manifest.js`; pin jelas bukan karakter (masker, karton, tutorial
  menggambar) sudah disaring saat unduh.

Buka `index.html` untuk contact sheet gabungan (kurasi + semua pin).

Gunakan katalog ini saat menyutradarai micro-ekspresi di
`rig-gambar/scenes/*.json`: padankan kolom **Preset studio** dengan
`BROW_MOOD_PRESETS` di `engine/acting.js` dan sprite `torso_*` di pack
karakter (`references/characters/bluey/sprites/`).

| File | Ekspresi | Preset studio | Sumber |
| --- | --- | --- | --- |
| `bluey_happy.png` | Senang | `happy` · `torso_smile` | [Happy Bluey Render — TJCRoger57](https://www.deviantart.com/mhjkn/art/Happy-Bluey-Render-1104901112) |
| `bluey_laughing.png` | Tertawa lepas | `laugh` · `torso_laugh` | [(Screenshot) Bluey Laughing S03E07 — Shiyamasaleem](https://www.deviantart.com/shiyamasaleem/art/Screenshot-Bluey-Laughing-S03E07-1088280221) |
| `bluey_sly_render.png` | Serem/nyengir licik (Unicorse) | `smug` / `cheeky` · `torso_grin_ee` | [Bluey Heeler Sly Expression Render — UPRailfanner9077](https://www.deviantart.com/uprailfanner9077/art/Bluey-Heeler-Sly-Expression-Render-1176179127) |
| `bluey_please_face.jpg` | Muka "please" mata anak anjing (Yoga Ball) | `shy` | [Bluey Please Face — Mario5LM3](https://www.deviantart.com/mario5lm3/art/Bluey-Please-Face-994776399) |
| `bluey_surprised_pin.jpg` | Kaget (pin Pinterest yang diminta) | `surprised` | [Pinterest — Bluey surprise face](https://ch.pinterest.com/pin/997547386239391727/) |
| `bluey_shocked.jpg` | Terkejut mata membelalak | `surprised` | [Bluey Heeler Shocked — benyamat](https://www.deviantart.com/benyamat/art/Bluey-Heeler-Shocked-1223644384) |
| `bluey_scream.jpg` | Menjerit | `angry` + mulut terbuka | [Bluey Scream — matuta2002](https://www.deviantart.com/matuta2002/art/Bluey-Scream-967921559) |
| `bluey_worried.png` | Khawatir/bingung (Bike) | `worried` · `torso_worried` | [(Screenshot) Bluey Being Worried S01E32 — Shiyamasaleem](https://www.deviantart.com/shiyamasaleem/art/%28Screenshot%29-Bluey-Being-Worried-%28S01E32%29-954746592) |
| `bluey_being_sad.png` | Sedih (Blue Mountains) | `sad` · `torso_sad` | [(Screenshot) Bluey Being Sad S01E14 — Shiyamasaleem](https://www.deviantart.com/shiyamasaleem/art/%28Screenshot%29-Bluey-Being-Sad-%28S01E14%29-974527407) |
| `bluey_sad_render.jpg` | Sedih render resmi (Tickle Crabs) | `sad` | [Bluey And Chilli Sad Renders — TJCRoger57](https://www.deviantart.com/mhjkn/art/Bluey-And-Chilli-Sad-Renders-989220393) |
| `bluey_crying_render.png` | Menangis berair | `sad` · `torso_crying` | [Bluey Heeler Crying Render — Mikolaj2009](https://www.deviantart.com/mikolaj2009/art/Bluey-Heeler-Crying-Render-1218500522) |
| `bluey_angry.png` | Marah | `angry` | [Angry Bluey — eackid2007](https://www.deviantart.com/eackid2007/art/Angry-Bluey-896437405) |
| `bluey_sleeping.png` | Tertidur | `relaxed` · `torso_blink` | [Bluey Sleeping — Babyshowfan2002](https://www.deviantart.com/babyshowfan2002/art/Bluey-Sleeping-1033974254) |
| `bluey_tired_render.png` | Lelah mengantuk | `relaxed` + `desk_hunch` | [Bluey heeler is tired render — brad090904](https://www.deviantart.com/brad090904/art/Bluey-heeler-is-tired-render-1320280449) |
| `bluey_sitting_render.png` | Netral/idle duduk | `neutral` | [Bluey sitting render — TJCRoger57](https://www.deviantart.com/mhjkn/art/Bluey-sitting-render-1062658656) |
| `bingo_sad.png` | Bingo sedih (Dance Mode) | `worried` (Bingo) | [Sad Bingo (Bluey) — Dfroggy20](https://www.deviantart.com/dfroggy20/art/Sad-Bingo-Bluey-985591535) |

Catatan pemakaian:

- Aturan emosi tetap mengikuti `AGENTS.md`: gunakan `worried` untuk
  keprihatinan/keraguan; `sad`/`torso_crying` hanya bila storyboard memang
  menulisakan tangisan.
- Amati bagaimana Bluey mengekspresikan emosi dengan bentuk mata dan alis yang
  minimal namun terbaca — mata membulat besar untuk kaget, alis miring untuk
  khawatir, dan kelopak bawah melengkung untuk senyum`happy`/`shy`.
- Pin terkait di Pinterest sekitar pin sumber mayoritas meme tanpa label yang
  jelas, jadi pelengkap katalog diambil dari screenshot/render yang berjudul
  eksplisit agar tiap emosi terverifikasi.
- Subfolder `pins/` sengaja tidak dikurasi satu per satu — label ekspresinya
  disusun dari **judul asli pinner** ("Bluey memohon", "BLUEY ASUSTADA",
  "Bluey cute face plis") lalu kata kunci pencarian, ditambah sinyal bentuk
  wajah dari teks otomatis (mata membelalak, mulut menganga, mata terpejam,
  lidah menjulur, dsb.) — jadi mendeskripsikan wajah, bukan sekelilingnya.
  8 pin tanpa judul maupun sinyal wajah ditandai "Belum terklasifikasi".
  Gunakan contact sheet untuk memilis; kalau ada label yang meleset, sunting
  `pins/manifest.json` (kolom `expr` dan `cat`) lalu buka ulang `index.html`.
