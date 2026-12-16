# Library Gerak Bluey untuk aistudio-new

Riset 2026-12-13 atas permintaan Maharaja: ekstrak cara gerak Bluey sebanyak mungkin, lengkap bukti visual, untuk dipakai langsung di engine scene JSON multi_rig.

## Sumber dan kejujuran metode

- **Teramati langsung (frame)**: 15 frame yang diupload Maharaja (`frame_0007`–`frame_0020`, detik 6–19 satu adegan, plus `frame_0030` 14,5s sofa). Strip berurutan per kategori ada di `bluey-motion-library/<kategori>/contact_sheet.jpg`. Timestamp di bawah merujuk detik pada nama file frame itu.
- **Teramati dari produksi**: Bluey dianimasikan in-house Ludo Studio dengan CelAction2D (puppet rig), storyboard 500–800 gambar per episode, animatic hitam-putih mengunci timing sebelum animasi. Sutradara menekankan shot panjang, tidak "cutty", staging satu bidang datar, close-up hanya bila penonton harus melihat sesuatu, wide untuk geografi ruang. Sumber: Australian Cinematographer Magazine, wawancara Joe Brumm/Costa Kassab/Rich Jeffrey; TV Tonight "How they make Bluey"; World Screen wawancara Brumm.
- **Prinsip umum**: 12 prinsip animasi (anticipation, squash-stretch, follow-through/overlap, slow in-out, arcs, timing, exaggeration) dengan dosis kecil khas Bluey: chunky, rounded-cube shape language, garis lembut, cel shadow sederhana.
- **Episode resmi YouTube** (Hotel, Beach, Pool, Yoga Ball, Sleepover, Magic Asparagus, Bingo, Dad Baby, Faceytalk, Mini Bluey) terverifikasi ada; subagent riset ini tidak punya live browser untuk menonton/merekamnya, jadi clip per gerakan dari episode belum bisa dibuat di sini. Pengganti visual saat ini: strip frame upload Maharaja + clip engine kita sendiri di `bluey-motion-library/clips-engine/`. Untuk strip/clip per episode, perlu sesi browser yang membuka YouTube dan mengambil frame pada timestamp yang ditandai **[cek episode]** di bawah.
- Padanan engine memakai kosakata yang benar-benar ada di repo: path keyframe smooth, `runs`, `jumps`, `sits`, `lounges`, `reaches`, `carries`, acting triggers (`alert_look, lean_in, point_gesture, nod_ack, turn_greet, offer_present, hop_settle, warm_laugh, desk_hunch, chest_tuck, open_explain, weight_shift, sofa_vault, sofa_climb, tumble_flop`), `gaze`+`eyeLeadSec`, `brows`, ekspresi `torso_smile/halfblink/blink/talk_mid/talk/eat/surprised/worried/grin_ee/laugh/sad/crying`, kamera keyframes, `occlusionMasks`, props.

## Aturan emas hasil ekstrak

1. **Mata dulu, kepala menyusul, berat pindah, badan bergerak, ekor/telinga terakhir.** Urutan ini yang membuat gerak terasa hidup; semua bagian mulai/berhenti di frame yang sama = stop motion.
2. **Shot panjang, cut hemat.** Satu ruang kontinu, karakter keluar-masuk frame; cut hanya untuk geografi baru atau reaksi yang harus besar.
3. **Kamera hampir selalu drift** pelan (push-in/pull-out/pan kecil), tidak pernah diam total.
4. **Karakter latar tidak pernah membeku**: napas, kedip, gaze shift, reaksi kecil dengan offset waktu.
5. **Hold adalah akting**: diam 0,5–1,5s dengan mikro-gerak sebelum payoff membuat komedi terbaca anak 4 tahun.
6. **Kontak fisik selalu terlihat**: sebab (ekor/prop/tangan) menyentuh akibat (hidung/badan) di frame yang sama.

---

## 1. Idle / hidup diam — bukti: `01-idle-hidup/contact_sheet.jpg`

| Gerak | Timing | Urutan tubuh | Padanan engine |
|---|---|---|---|
| Napas tidur | siklus 2,5–3,5s, dada naik 1–2% tinggi badan | dada → bahu tertinggal 0,1s → kepala ikut sangat kecil | pose_track breath; atau path y mikro ±0,01 + `torso_halfblink` |
| Napas bangun | siklus 2–3s, lebih kecil | dada → bahu | `weight_shift` berkala + path mikro |
| Kedip normal | tutup 0,08–0,12s, tiap 2,5–5s, tidak serempak antar karakter | kelopak saja, kepala diam | `torso_blink` dijadwalkan offset per aktor |
| Kedip lambat mengantuk | tutup 0,25–0,4s, buka tidak penuh | kelopak → kepala menunduk 2–3° | `torso_halfblink` + path rot kecil |
| Gaze shift | mata pindah 0,1–0,2s, kepala menyusul 0,15–0,3s bila penting | mata → kepala → badan jarang | `gaze` target + `eyeLeadSec 0.10` |
| Telinga twitch | 0,15s, satu telinga, saat dengar suara | telinga → mata ke arah suara | kurang: trigger `ear_twitch` (baru) |
| Ekor wag pelan | osilasi 0,8–1,2s, amplitudo kecil | pangkal → ujung tertinggal | tail track rapat 0,25s / rig tail sway |
| Ekor wag excited | 0,3–0,5s, amplitudo besar, badan ikut goyang | badan → ekor | tail track + `hop_settle` |
| Weight shift berdiri | pindah tumpuan tiap 2–4s, pinggul geser 2–4% | pinggul → bahu lawan → kepala stabil | `weight_shift` |
| Sway menunggu | osilasi 1,5–2,5s sangat kecil | badan utuh, kaki tetap | path x mikro smooth |
| Garuk/grooming kecil | 0,6–1,2s | tangan/kaki → kepala menunduk | `reaches` + `chest_tuck` |
| Menguap | buka 0,4s, hold 0,3s, tutup 0,3s, mata menyipit | mulut → mata → bahu naik | kurang: `torso_yawn` (baru) |

Teramati: frame 14–19s Bandit diam di bawah kardus tapi mata/alis/mulut berubah tiap detik; Bingo di samping bereaksi offset. Diam Bluey = wajah bekerja, badan hemat.

## 2. Jalan / lari

| Gerak | Timing | Urutan tubuh | Padanan engine |
|---|---|---|---|
| Jalan santai | siklus langkah 0,55–0,75s, bob 2x per siklus | kontak kaki → badan turun → pass naik → lengan lawan kaki | `runs` sinkron perpindahan path; jangan jalan di tempat lalu digeser |
| Jalan anak excited | siklus 0,4–0,55s, langkah pendek, badan condong depan 5–8° | lean → langkah → lengan ayun besar | `runs` + path rapat 0,2–0,4s |
| Lari | siklus 0,3–0,45s, ada fase melayang, lean 10–15° | dorong kaki belakang → melayang → mendarat depan | `runs` cepat + path smooth, bob lebih besar |
| Start jalan/lari | anticipation crouch 0,15–0,25s lalu meledak | tekuk lutut → condong → langkah pertama panjang | keyframe mundur kecil sebelum path maju |
| Berhenti | skid/overshoot 0,2–0,4s, badan lanjut lalu balik | kaki rem → badan overshoot → settle | path overshoot 1 keyframe + `hop_settle` |
| Turnaround | 0,18–0,24s di beat tumpuan kaki, volume tetap | mata ke arah baru → kepala → badan pivot | path fx flip di keyframe tumpuan, \|fx\|≥0,96 |
| Jalan mundur waspada | langkah kecil 0,5s, tangan terangkat | mata terkunci target → kaki mundur → badan condong jauh | path mundur + `reaches` defensif |
| Tip-toe / mengendap | langkah 0,7–0,9s, badan rendah, lengan seimbang | kaki jinjit → badan sway → kepala stabil | path lambat + bob kecil + `chest_tuck` |
| Jalan sedih | siklus 0,8–1s, kepala tunduk, lengan lemas, ekor turun | kepala → bahu → langkah berat | `runs` lambat + `brows sad` + `torso_sad` |
| Jalan bangga | dada busung, langkah tegas 0,5s, dagu naik | dada → langkah → ekor naik | `runs` + `brows smug` + `torso_grin_ee` |
| Shuffle menyamping | geser 0,4s per langkah, badan tetap menghadap penonton | pinggul → kaki menyusul | path x + fx tetap |
| Jog in place menunggu | siklus 0,35s di tempat, tatap target | kaki → badan bob → lengan | `runs` tanpa perpindahan (sengaja, untuk ejekan) **[cek episode: Yoga Ball/Obstacle]** |

## 3. Lompat / jatuh / mendarat

| Gerak | Timing | Urutan tubuh | Padanan engine |
|---|---|---|---|
| Lompat senang | crouch 0,2s, naik 0,25s, hold puncak 0,1s, turun 0,25s | tekuk → stretch naik → squash mendarat → settle | `jumps` 4-tuple + `hop_settle` |
| Lompat kaget | tanpa crouch, 0,15s naik, kaki menekuk | mata lebar → badan terangkat → mendarat goyah | `jumps` pendek + `torso_surprised` |
| Jatuh terduduk | 0,3s turun, squash 0,15s, diam kaget 0,5s | badan turun → pantat kontak → kepala terakhir | path y + `sits` + hold |
| Tumble / berguling | 0,6–1s, satu putaran, kaki di udara | bahu dulu → badan → kaki follow | `tumble_flop` |
| Flop ke sofa/kasur | lompat kecil 0,3s, tenggelam cushion 0,3s, bounce damped 0,6s | badan → cushion turun → anggota badan lemas | `sofa_vault`/`tumble_flop` + `lounges` |
| Panjat sofa | tangan pegang 0,2s, lutut naik 0,3s, badan menyusul | tangan → lutut → pinggul → duduk | `sofa_climb` |
| Bounce di bola/kasur | siklus 0,5–0,7s, squash di titik bawah | kontak squash → stretch naik | path y osilasi + skala y (kurang: squash per aktor) **[cek episode: Yoga Ball]** |
| Mendarat keras lucu | squash besar 0,12s, bintang/pusing 0,8s | badan gepeng sesaat → pulih → mata spiral | kurang: `torso_dizzy` ada; squash belum |

## 4. Duduk / rebah / tidur sofa — bukti: `04-duduk-rebah-sofa/contact_sheet.jpg`

| Gerak | Timing | Urutan tubuh | Padanan engine |
|---|---|---|---|
| Duduk turun | mundur sampai kaki menyentuh, tekuk 0,3s, tenggelam 0,2s | pinggul → cushion → bahu rileks | `sits` + path y turun bertahap |
| Rebah miring natural | kepala di bantal/armrest, kaki menekuk, lengan lemas, badan mengikuti bidang sofa | kepala → punggung → kaki | pose tiduran + `lounges` sudut landai, contact shadow |
| Tidur pulas | napas lambat, mulut kecil terbuka, sesekali smack bibir | dada → kepala sangat kecil | pose tidur + breath |
| Geli saat tidur | hidung kerut 0,2s, tangan menggosok 0,5s, belum bangun | hidung → tangan → badan menggeliat | pose geli / `reaches` ke wajah |
| Terbangun bertahap | geli → gosok → mata terbuka → kepala naik → dada naik → duduk, total 2–3s | wajah → kepala → torso → pinggul | pose bangun → transisi modular → `sits` |
| Duduk lemas sedih | bahu turun, kepala tunduk, tangan di pangkuan | bahu → kepala → diam | `chest_tuck` + `torso_sad` (frame 14s) |
| Bangun dari sofa | condong depan 0,2s, tangan dorong cushion, berdiri overshoot kecil | torso → tangan → kaki | path + `weight_shift` |
| Geser duduk mendekat | angkat pantat kecil, geser 0,3s, duduk lagi | pinggul → badan | path mikro + `sits` (shot07: 18–22 keyframe mikro) |

Teramati frame 14,5s: tiga karakter rebah beda pose di sofa L, semua menempel cushion, kepala ditopang bantal/armrest, kaki menekuk santai, tone menyatu. Ini standar kontak sofa kita.

## 5. Reaksi wajah — bukti: `05-reaksi-wajah/contact_sheet.jpg`

| Reaksi | Timing | Urutan | Padanan engine |
|---|---|---|---|
| Kaget | mata lebar 0,1s, alis naik, mulut O, kepala mundur, hold 0,4–0,8s | mata → alis → mulut → kepala | `torso_surprised` + `brows surprised` + `alert_look` |
| Takjub/wonder | mata membesar pelan 0,4s, mulut O kecil, lean-in | mata → lean → tangan naik | `lean_in` + `brows curious` |
| Geli | hidung kerut, mata menyipit, bahu naik, shake kecil 0,5s | hidung → mata → bahu | pose geli; kurang `torso_ticklish` |
| Kesal | alis turun miring, mulut garis, tatap menyamping, hold | alis → mata → mulut | `brows angry/skeptical` + `torso_worried` |
| Malu | mata melirik bawah, senyum kecil, badan menyusut | mata → kepala tunduk → bahu | `brows shy` + `chest_tuck` |
| Bangga | dagu naik, mata setengah, senyum miring, dada busung | dagu → dada → ekor | `brows smug` + `torso_grin_ee` |
| Kecewa | alis tengah naik, mulut turun, bahu jatuh bertahap 0,6s | alis → mulut → bahu | `brows sad` + `torso_sad` |
| Lega | hembus, bahu turun, mata tutup sebentar, senyum | napas → bahu → mata | `torso_halfblink` + `weight_shift` |
| Bingung | kepala miring 8–12°, satu alis naik, mulut kecil | kepala → alis → gaze | `brows curious` + rot kepala (kurang: head tilt) |
| Double-take | lihat, palingkan, jeda 0,2s, lihat lagi lebih lebar | mata → kepala → freeze → snap | `alert_look` dua tahap |
| Please face | mata sangat besar berkilau, tangan menyatu, lean-up | mata → tangan → badan | kurang: `torso_plead` **[cek episode: Yoga Ball]** |
| Pusing | mata spiral/setengah, sway melingkar 0,8s | mata → badan sway | `torso_dizzy` + path sway |

Teramati frame 9–11s: Chilli netral → kaget (mata/alis/mulut sekaligus, tangan naik) → sadar menjelaskan. Frame 15–18s: harap → kecewa → lega dalam 3 detik, hanya wajah + bahu.

## 6. Gestur dialog — bukti: `06-gestur-dialog/contact_sheet.jpg`

| Gestur | Timing | Urutan | Padanan engine |
|---|---|---|---|
| Menunjuk | lengan terangkat 0,2s, hold selama kata kunci, turun | mata ke target → lengan → badan ikut | `point_gesture` + gaze |
| Menjelaskan | dua tangan terbuka bergantian mengikuti frasa | tangan → kepala angguk kecil | `open_explain` |
| Mengangkat bahu | bahu naik 0,2s, telapak terbuka, kepala miring | bahu → tangan → kepala | kurang: `shrug` (baru) |
| Tangan di pinggang | siku keluar, dada busung, dagu naik | tangan → dada → tatap | kurang: `hands_on_hips` (baru) |
| Lean-in rahasia | badan condong 0,4s, suara kecil, mata melirik | torso → kepala → mata | `lean_in` |
| Mundur menolak | langkah mundur + tangan menolak | tangan → kaki → badan | path mundur + `reaches` |
| Angguk setuju | 2 angguk kecil 0,4s, mata tetap kontak | kepala → bahu | `nod_ack` |
| Geleng | 2–3 ayun kepala 0,6s, mata tutup sebagian | kepala → telinga follow | kurang: `head_shake` (baru) |
| Menyambut/melambai | lengan naik, ayun 2x, badan bounce kecil | lengan → badan | `turn_greet` |
| Menawarkan | dua tangan menjulur, badan condong, tatap penerima | tangan → lean → gaze | `offer_present` |
| Berpikir | tangan ke dagu, mata naik menyamping, diam 0,8s | tangan → mata → hold | kurang: `think` (baru) |
| Berbisik ke penonton | lean ke kamera, tangan di mulut | lean → tangan → mata ke kamera | `lean_in` + gaze kamera |

## 7. Bermain fisik — bukti: `07-sembunyi-mengintip/contact_sheet.jpg`, clip engine

| Gerak | Timing | Urutan | Padanan engine |
|---|---|---|---|
| Sembunyi di balik sofa/pintu | badan hilang, telinga/ekor bocor sebagai petunjuk | badan masuk occlusion → ekor terakhir | `occlusionMasks` + depth mid |
| Mengintip | kepala muncul perlahan 0,5s, mata dulu, mundur cepat bila ketahuan | mata → kepala → badan | path dari balik mask + `alert_look` (frame 6–9s Bingo di pintu) |
| Ekor mengganggu dari persembunyian | sapuan berulang amplitudo naik, jeda antar sapuan | ekor muncul → kontak hidung → mundur | tail track rapat + occlusion sandaran (clip `ekor-ganggu-tidur.mp4`) |
| Menarik tali/ekor | lean mundur, kaki menahan, badan bergetar usaha | tangan pegang → lean → kaki skid | `reaches` + path mundur + shake |
| Ditarik | badan condong ke penarik, langkah kecil terseret | tangan → badan → kaki menyusul | path + `runs` kecil |
| Mendorong | bahu/tangan kontak, kaki melangkah dorong | kontak → langkah → prop bergerak | `carries`/prop track sinkron |
| Berputar seperti gasing | spin 0,6–1s, lengan keluar, berhenti pusing | putar → sway → dizzy | kurang: spin fx + `torso_dizzy` |
| Limbo | badan melengkung mundur bertahap, lengan seimbang | kepala → punggung → kaki | kurang: pose limbo |
| Mengejar | pengejar lean depan, yang dikejar menoleh berkala | gaze → lari → cek belakang | dua `runs` offset + gaze |
| Tabrakan lembut | kontak, squash kecil, mundur 0,2s, reaksi wajah | kontak → squash → wajah | path berhenti + `hop_settle` |
| Tickling | tangan cepat kecil, korban menggeliat tertawa | tangan → badan korban shake | `reaches` cepat + `warm_laugh` |
| Freeze permainan | semua membeku mid-pose, mata tetap bergerak | badan stop → mata hidup | hold path + gaze/blink saja **[cek episode: Magic Xylophone]** |
| Berubah jadi hewan | turun empat kaki, gerak hewan, suara | badan turun → kepala → ekor | kurang: pose quadruped **[cek episode: Magic Asparagus]** |
| Elevator turun perlahan | badan turun vertikal kaku sambil bicara | badan utuh turun, wajah tetap | path y lurus + `torso_talk` **[cek episode: Yoga Ball]** |
| Bounce anak di bola | angkat, pantul berulang, reaksi berubah senang→pusing | angkat → pantul → wajah | `carries` + path y osilasi **[cek episode: Yoga Ball]** |

## 8. Kamera — bukti: `08-kamera-insert/contact_sheet.jpg`

| Shot | Kapan | Timing | Padanan engine |
|---|---|---|---|
| Wide establishing | geografi ruang baru, semua posisi terbaca | hold 1,5–3s, drift sangat pelan | kamera zoom ~1,1–1,3 drift |
| Medium two-shot | dialog dua karakter | drift push-in 5–10% selama shot | kamera keyframes |
| CU wajah | reaksi/keputusan penting | push-in 0,5–1s atau cut langsung | zoom 2,3–3,0 fokus wajah |
| Insert prop/jejak | cerita tanpa dialog (jejak kaki basah = hujan) | hold 1–2s diam | cut ke prop, kamera diam/drift kecil (frame 12–13s) |
| Zoom kaget | payoff gag | push cepat 0,25–0,4s ke 2,9–3,5x, hold 0,6–1s, release 0,4s | kamera keyframes intra-cut |
| Pan tracking | karakter menyeberang ruang | kamera mengikuti dengan lag 0,2s | fokus kamera mengikuti path aktor |
| Reaction shot | setelah aksi, wajah penerima | cut, hold 0,8–1,5s mikro-gerak | cut + CU + ekspresi |
| Cut vs kontinu | kontinu bila ruang sama; cut bila geografi/reaksi besar | shot rata-rata panjang | target ≤4 cut per 10s |
| Slow-mo momen | keajaiban kecil (capung) | gerak sangat lambat + blur layer | kurang: time scale per aktor |
| Foreground occlusion | kedalaman: daun/pintu/meja di depan | karakter lewat belakang foreground | `occlusionMasks` + depth |

## 9. Timing komedi

| Pola | Timing | Padanan |
|---|---|---|
| Hold sebelum payoff | diam mikro-gerak 0,5–1,5s, lalu aksi cepat | path hold + blink/gaze |
| Pengulangan 3x eskalasi | sama, sama lebih besar, ketiga meledak/berbalik | tiga beat path/zoom naik |
| Freeze kaget | semua stop 0,3–0,6s, satu mata berkedip | hold + `torso_blink` satu aktor |
| Double-take | lihat–paling–jeda 0,2s–snap | `alert_look` dua tahap |
| Reaksi terlambat | aksi, jeda 0,3s, reaksi besar | trigger digeser 0,3s dari kontak |
| Anticipation palsu | siap-siap besar, hasil kecil | crouch besar + aksi mini |
| Callback visual | pose/prop awal kembali dengan makna baru di akhir | pose sama, ekspresi beda |
| Beat sedih diam | musik/gerak berhenti, wajah saja 2–3s | CU + mikro-gerak (frame 14–17s) |

## 10. Interaksi prop/set dan tone

- Kontak sofa: cushion turun 0,2s setelah badan kontak, contact shadow di bawah badan, kaki tidak menembus bidang dudukan.
- Kontak meja: tangan/prop menyentuh permukaan dengan bayangan kecil; karakter tidak melintasi meja foreground saat mengejar — rute mengitari.
- Pintu: karakter muncul dari balik kusen dengan occlusion, kepala/mata dulu (frame 6–9s).
- Bayangan: cel shadow sederhana searah, top light lembut, floor bounce hangat; karakter dan background satu palet pastel, garis cokelat lembut bukan hitam keras.
- Shape language chunky rounded-cube: prop dan set disederhanakan ke fitur ikonik, garis paralel rapi, perspektif datar satu bidang.
- Warna purposeful: palet berubah mengikuti mood/lokasi, saturasi dijaga harmonis (engine: contrast ~0,94, saturation ~0,97, brightness ~1,02, sepia ~0,05, edge softness ~0,35).

## Fitur engine yang masih kurang (prioritas)

1. Segmen ekor menyambung dengan occlusion di belakang sandaran (ekor tidak terbaca gumpalan terpisah).
2. Squash-stretch per aktor (landing, bounce, tabrakan).
3. Trigger baru: `ear_twitch`, `shrug`, `hands_on_hips`, `head_shake`, `think`, `torso_yawn`, `torso_ticklish`, `torso_plead`.
4. Head tilt dan geleng sebagai parameter acting.
5. Spin/limbo/quadruped pose untuk gag fisik.
6. Time scale per aktor untuk slow-mo.
7. Rig modular penuh untuk pemeran manusia (Naoki) setara pack binatang — kesimpulan tes Popo.

## Bukti visual yang menyertai

- `bluey-motion-library/01-idle-hidup/contact_sheet.jpg`
- `bluey-motion-library/04-duduk-rebah-sofa/contact_sheet.jpg`
- `bluey-motion-library/05-reaksi-wajah/contact_sheet.jpg`
- `bluey-motion-library/06-gestur-dialog/contact_sheet.jpg`
- `bluey-motion-library/07-sembunyi-mengintip/contact_sheet.jpg`
- `bluey-motion-library/08-kamera-insert/contact_sheet.jpg`
- `bluey-motion-library/clips-engine/ekor-ganggu-tidur.mp4` (0–4s Page 1 sofa)
- `bluey-motion-library/clips-engine/terbangun-bertahap.mp4` (4–7s)
- `bluey-motion-library/clips-engine/mengejar-raih-ekor.mp4` (7–10s)

Kategori 2, 3, 9, 10 belum punya strip frame karena frame upload Maharaja hanya mencakup adegan diam/reaksi/sofa; strip-nya perlu diambil dari episode resmi lewat sesi browser (timestamp target: Yoga Ball bounce/elevator, Magic Asparagus berubah hewan, Hotel lari-lari koridor, Sleepover gerak mengantuk, Beach jalan/lari pantai, Pool lompat air).
