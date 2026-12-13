# Katalog Motion Set Transparan — karakter kita memerankan pola gerak Bluey

Gerakan Bluey hanya acuan pola (timing, urutan tubuh, spacing) dan referensi masking siluet untuk studi internal. Semua clip/strip di bawah diperankan rig modular karakter kita (Popo, Poncat, Belang, Bobol), tanpa background, canvas 800x720, baseline kaki y=650, 30 fps. Format: WebM alpha (VP9 yuva420p) + strip PNG frame di checkerboard + scene JSON reproduksibel.

Total: **62 gerakan**, 137.267 detik render gabungan.

## 01-idle (4 gerakan)

Contact sheet: `contact-sheets/01-idle.jpg` · referensi masking: `reference-masking/01-idle-hidup.jpg`

| Gerakan | Karakter | Durasi | Frame | Clip alpha | Strip | Padanan engine |
|---|---|---:|---:|---|---|---|
| Idle napas + weight shift (`idle-napas`) | popo | 2.4s | 72 | `clips/idle-napas.webm` | `strips/idle-napas.jpg` | weight_shift + gaze |
| Kedip + gaze shift (mata dulu) (`kedip-gaze`) | belang | 2.0s | 60 | `clips/kedip-gaze.webm` | `strips/kedip-gaze.jpg` | gaze eyeLead 0.10 + torso_blink |
| Ekor wag excited + hop (`ekor-wag`) | poncat | 1.8s | 54 | `clips/ekor-wag.webm` | `strips/ekor-wag.jpg` | hop_settle + grin (tail rig follow-through) |
| Mengantuk kedip lambat (approx menguap) (`mengantuk`) | bobol | 2.2s | 66 | `clips/mengantuk.webm` | `strips/mengantuk.jpg` | torso_halfblink + chest_tuck; torso_yawn belum ada |

## 02-jalan-lari (10 gerakan)

Contact sheet: `contact-sheets/02-jalan-lari.jpg` · referensi masking: belum ada frame sumber untuk kategori ini

| Gerakan | Karakter | Durasi | Frame | Clip alpha | Strip | Padanan engine |
|---|---|---:|---:|---|---|---|
| Jalan santai (`jalan-santai`) | popo | 2.2s | 66 | `clips/jalan-santai.webm` | `strips/jalan-santai.jpg` | runs sinkron path |
| Jalan anak excited (`jalan-excited`) | bobol | 1.8s | 54 | `clips/jalan-excited.webm` | `strips/jalan-excited.jpg` | runs cepat + hop |
| Lari (`lari`) | poncat | 1.6s | 48 | `clips/lari.webm` | `strips/lari.jpg` | runs cepat lean path |
| Start lari (anticipation crouch) (`start-lari`) | belang | 1.8s | 54 | `clips/start-lari.webm` | `strips/start-lari.jpg` | keyframe mundur kecil lalu runs |
| Berhenti skid overshoot (`berhenti-skid`) | poncat | 1.8s | 54 | `clips/berhenti-skid.webm` | `strips/berhenti-skid.jpg` | path overshoot + hop_settle |
| Turnaround di beat tumpuan (`turnaround`) | popo | 2.0s | 60 | `clips/turnaround.webm` | `strips/turnaround.jpg` | view flip 0.2s di pivot, volume tetap |
| Mengendap tip-toe (`mengendap`) | bobol | 2.4s | 72 | `clips/mengendap.webm` | `strips/mengendap.jpg` | path lambat + chest_tuck |
| Jalan sedih (`jalan-sedih`) | belang | 2.4s | 72 | `clips/jalan-sedih.webm` | `strips/jalan-sedih.jpg` | runs lambat + brows sad (tanpa tangis) |
| Jalan bangga (`jalan-bangga`) | poncat | 2.0s | 60 | `clips/jalan-bangga.webm` | `strips/jalan-bangga.jpg` | runs + brows smug + grin |
| Jalan mundur waspada (`mundur-waspada`) | popo | 2.0s | 60 | `clips/mundur-waspada.webm` | `strips/mundur-waspada.jpg` | path mundur + reaches defensif |

## 03-lompat (6 gerakan)

Contact sheet: `contact-sheets/03-lompat.jpg` · referensi masking: belum ada frame sumber untuk kategori ini

| Gerakan | Karakter | Durasi | Frame | Clip alpha | Strip | Padanan engine |
|---|---|---:|---:|---|---|---|
| Lompat senang (`lompat-senang`) | bobol | 1.6s | 48 | `clips/lompat-senang.webm` | `strips/lompat-senang.jpg` | jumps 4-tuple + landings + hop_settle |
| Lompat kaget (`lompat-kaget`) | poncat | 1.4s | 42 | `clips/lompat-kaget.webm` | `strips/lompat-kaget.jpg` | jumps pendek + surprised |
| Jatuh terduduk + freeze (`jatuh-duduk`) | popo | 1.8s | 54 | `clips/jatuh-duduk.webm` | `strips/jatuh-duduk.jpg` | jumps turun + sits + hold |
| Tumble flop (`tumble-flop`) | bobol | 1.8s | 54 | `clips/tumble-flop.webm` | `strips/tumble-flop.jpg` | tumble_flop trigger + path |
| Panjat naik (sofa_climb tanpa sofa) (`panjat-naik`) | belang | 2.0s | 60 | `clips/panjat-naik.webm` | `strips/panjat-naik.jpg` | sofa_climb + lounges |
| Bounce berulang (`bounce`) | popo | 2.0s | 60 | `clips/bounce.webm` | `strips/bounce.jpg` | jumps berulang (squash per aktor belum ada) |

## 04-sofa-tidur (6 gerakan)

Contact sheet: `contact-sheets/04-sofa-tidur.jpg` · referensi masking: `reference-masking/04-duduk-rebah-sofa.jpg`

| Gerakan | Karakter | Durasi | Frame | Clip alpha | Strip | Padanan engine |
|---|---|---:|---:|---|---|---|
| Duduk turun tenggelam (`duduk-turun`) | belang | 2.0s | 60 | `clips/duduk-turun.webm` | `strips/duduk-turun.jpg` | sits + path y bertahap |
| Rebah tidur natural (pose rig) (`rebah-tidur`) | popo | 2.6s | 78 | `clips/rebah-tidur.webm` | `strips/rebah-tidur.jpg` | pose_tidur + breath life |
| Geli saat tidur (`geli-tidur`) | popo | 2.2s | 66 | `clips/geli-tidur.webm` | `strips/geli-tidur.jpg` | pose_geli + shake life |
| Terbangun bertahap ke modular (`terbangun`) | popo | 2.8s | 84 | `clips/terbangun.webm` | `strips/terbangun.jpg` | pose_bangun -> __modular__ -> sits |
| Duduk lemas sedih (`duduk-lemas`) | belang | 2.2s | 66 | `clips/duduk-lemas.webm` | `strips/duduk-lemas.jpg` | sits + chest_tuck + worried |
| Bangun dari duduk (`bangun-berdiri`) | bobol | 2.0s | 60 | `clips/bangun-berdiri.webm` | `strips/bangun-berdiri.jpg` | sits keluar + weight_shift + hop |

## 05-reaksi-wajah (9 gerakan)

Contact sheet: `contact-sheets/05-reaksi-wajah.jpg` · referensi masking: `reference-masking/05-reaksi-wajah.jpg`

| Gerakan | Karakter | Durasi | Frame | Clip alpha | Strip | Padanan engine |
|---|---|---:|---:|---|---|---|
| Reaksi kaget + hold (`reaksi-kaget`) | poncat | 1.8s | 54 | `clips/reaksi-kaget.webm` | `strips/reaksi-kaget.jpg` | ekspresi+brows+trigger |
| Takjub lean-in (`reaksi-takjub`) | popo | 1.8s | 54 | `clips/reaksi-takjub.webm` | `strips/reaksi-takjub.jpg` | ekspresi+brows+trigger |
| Kesal tatap menyamping (`reaksi-kesal`) | belang | 1.8s | 54 | `clips/reaksi-kesal.webm` | `strips/reaksi-kesal.jpg` | ekspresi+brows+trigger |
| Malu menyusut (`reaksi-malu`) | bobol | 1.8s | 54 | `clips/reaksi-malu.webm` | `strips/reaksi-malu.jpg` | ekspresi+brows+trigger |
| Bangga dagu naik (`reaksi-bangga`) | poncat | 1.8s | 54 | `clips/reaksi-bangga.webm` | `strips/reaksi-bangga.jpg` | ekspresi+brows+trigger |
| Kecewa lalu lega (`reaksi-kecewa-lega`) | belang | 1.8s | 54 | `clips/reaksi-kecewa-lega.webm` | `strips/reaksi-kecewa-lega.jpg` | ekspresi+brows+trigger |
| Double-take (`double-take`) | popo | 1.8s | 54 | `clips/double-take.webm` | `strips/double-take.jpg` | ekspresi+brows+trigger |
| Tertawa hangat (`tertawa`) | bobol | 1.8s | 54 | `clips/tertawa.webm` | `strips/tertawa.jpg` | ekspresi+brows+trigger |
| Pusing sway (`pusing`) | poncat | 2.0s | 60 | `clips/pusing.webm` | `strips/pusing.jpg` | path sway + worried; torso_dizzy tidak ada di pack ini |

## 06-gestur (7 gerakan)

Contact sheet: `contact-sheets/06-gestur.jpg` · referensi masking: `reference-masking/06-gestur-dialog.jpg`

| Gerakan | Karakter | Durasi | Frame | Clip alpha | Strip | Padanan engine |
|---|---|---:|---:|---|---|---|
| Menunjuk (`menunjuk`) | belang | 1.8s | 54 | `clips/menunjuk.webm` | `strips/menunjuk.jpg` | point_gesture + gaze |
| Menjelaskan dua tangan (`menjelaskan`) | popo | 2.2s | 66 | `clips/menjelaskan.webm` | `strips/menjelaskan.jpg` | open_explain + talk |
| Lean-in rahasia (`lean-in-rahasia`) | bobol | 2.0s | 60 | `clips/lean-in-rahasia.webm` | `strips/lean-in-rahasia.jpg` | lean_in + gaze menyamping |
| Angguk setuju (`angguk`) | belang | 1.6s | 48 | `clips/angguk.webm` | `strips/angguk.jpg` | nod_ack x2 |
| Melambai menyambut (`melambai`) | popo | 1.8s | 54 | `clips/melambai.webm` | `strips/melambai.jpg` | waves + turn_greet |
| Menawarkan dua tangan (`menawarkan`) | bobol | 2.0s | 60 | `clips/menawarkan.webm` | `strips/menawarkan.jpg` | offer_present + reaches |
| Mundur menolak (`mundur-menolak`) | poncat | 1.8s | 54 | `clips/mundur-menolak.webm` | `strips/mundur-menolak.jpg` | path mundur + reaches |

## 07-bermain (8 gerakan)

Contact sheet: `contact-sheets/07-bermain.jpg` · referensi masking: belum ada frame sumber untuk kategori ini

| Gerakan | Karakter | Durasi | Frame | Clip alpha | Strip | Padanan engine |
|---|---|---:|---:|---|---|---|
| Sembunyi lalu mengintip (`sembunyi-intip`) | poncat | 2.4s | 72 | `clips/sembunyi-intip.webm` | `strips/sembunyi-intip.jpg` | path turun-naik; occlusion mask di scene produksi |
| Mengejar lean depan (`mengejar`) | popo | 1.8s | 54 | `clips/mengejar.webm` | `strips/mengejar.jpg` | runs + reaches + gaze |
| Meraih dua tangan (`meraih`) | bobol | 1.8s | 54 | `clips/meraih.webm` | `strips/meraih.jpg` | reaches + lean_in |
| Menarik lean mundur bergetar (`menarik`) | belang | 2.2s | 66 | `clips/menarik.webm` | `strips/menarik.jpg` | reaches + path mundur shake |
| Ditarik terseret (`ditarik`) | poncat | 2.0s | 60 | `clips/ditarik.webm` | `strips/ditarik.jpg` | path terseret + runs kecil |
| Berputar lalu pusing (`berputar-pusing`) | bobol | 2.2s | 66 | `clips/berputar-pusing.webm` | `strips/berputar-pusing.jpg` | view berganti cepat + sway; spin fx belum ada |
| Freeze badan, mata hidup (`freeze-mata-hidup`) | belang | 2.0s | 60 | `clips/freeze-mata-hidup.webm` | `strips/freeze-mata-hidup.jpg` | hold path + gaze/blink saja |
| Geli shake tertawa (`geli-shake`) | popo | 1.8s | 54 | `clips/geli-shake.webm` | `strips/geli-shake.jpg` | warm_laugh + path shake kecil |

## 08-convert-prioritas (12 gerakan)

Contact sheet: `contact-sheets/08-convert-prioritas.jpg` · acuan: 286 frame referensi Bluey (katalog referensi terpisah) · scene gabungan: `scenes/_convert.json`

| Gerakan | Karakter | Durasi | Frame | Clip alpha | Strip | Padanan engine |
|---|---|---:|---:|---|---|---|
| Intip balik sofa: telinga-mata-kepala bertahap (`intip-balik-sofa`) | poncat | 3.0s | 90 | `clips/intip-balik-sofa.webm` | `strips/intip-balik-sofa.jpg` | depth mid + prop cushion depan sbg sandaran (occlusion transparan); gaze dulu |
| CU wajah acting: emosi berganti mata/alis/mulut (`cu-wajah-acting`) | belang | 3.2s | 96 | `clips/cu-wajah-acting.webm` | `strips/cu-wajah-acting.jpg` | camera zoom wajah; meringis approx worried+brows (expr meringis belum ada) |
| Mengantuk bertahap lalu terbangun terkejut (`mengantuk-terbangun-bertahap`) | popo | 3.6s | 108 | `clips/mengantuk-terbangun-bertahap.webm` | `strips/mengantuk-terbangun-bertahap.jpg` | mata->kepala->berat->pose tidur->pose bangun->modular sits |
| Meniru serempak dua aktor offset kecil (`meniru-serempak`) | popo+bobol | 3.0s | 90 | `clips/meniru-serempak.webm` | `strips/meniru-serempak.jpg` | trigger sama offset 0.12s; pose sama berdampingan |
| Tangan di pinggang: sikap tegas/bangga (`tangan-di-pinggang`) | poncat | 2.6s | 78 | `clips/tangan-di-pinggang.webm` | `strips/tangan-di-pinggang.jpg` | trigger BARU hands_on_hips di engine/acting.js |
| Transisi berkaki empat ke berdiri (`transisi-berkaki-empat`) | belang | 3.2s | 96 | `clips/transisi-berkaki-empat.webm` | `strips/transisi-berkaki-empat.jpg` | pose_merangkak (full_pose pack) crossfade ke modular; bukan rig berkaki empat penuh |
| Gendong berbeban jalan hati-hati (`gendong-angkat-berbeban`) | belang+bobol | 3.2s | 96 | `clips/gendong-angkat-berbeban.webm` | `strips/gendong-angkat-berbeban.jpg` | penggendong runs lambat+reaches menopang; digendong sits kaki menggantung approx |
| Sembunyi tertutup CU: hanya mata melirik (`sembunyi-tertutup-cu`) | poncat | 2.8s | 84 | `clips/sembunyi-tertutup-cu.webm` | `strips/sembunyi-tertutup-cu.jpg` | prop gelap depan menutup badan; gaze/blink hidup; zoom CU |
| Rebah prop empuk kelompok napas tak sinkron (`rebah-prop-empuk-kelompok`) | popo+belang+bobol | 3.2s | 96 | `clips/rebah-prop-empuk-kelompok.webm` | `strips/rebah-prop-empuk-kelompok.jpg` | pose tidur + sits/lounge offset; cushion lebar di belakang |
| Freeze badan CU, mata/kedip/alis hidup (`freeze-mata-hidup-cu`) | poncat | 2.8s | 84 | `clips/freeze-mata-hidup-cu.webm` | `strips/freeze-mata-hidup-cu.jpg` | versi CU dari freeze-mata-hidup (07); badan diam total |
| Wajah masuk dari tepi frame CU lalu mundur (`masuk-frame-tepi-cu`) | bobol | 3.0s | 90 | `clips/masuk-frame-tepi-cu.webm` | `strips/masuk-frame-tepi-cu.jpg` | path raw dari luar frame; scale besar CU |
| Insert prop bercerita: ekor bergerak sendiri (`insert-prop-bercerita`) | poncat+ekor | 3.0s | 90 | `clips/insert-prop-bercerita.webm` | `strips/insert-prop-bercerita.jpg` | tail_rope prop menyapu dari balik sandaran; pemilik hanya kepala mengintip |

## Belum bisa / fitur engine kurang

- Menguap, geli wajah, please-face: ekspresi `torso_yawn/ticklish/plead` belum ada; versi mengantuk/geli memakai halfblink/pose/shake.
- Shrug, geleng, berpikir, ear-twitch: trigger belum ada. Tangan di pinggang SUDAH ada (`hands_on_hips`, batch convert).
- Squash-stretch per aktor, spin/limbo, slow-mo per aktor: belum ada. Quadruped: pose merangkak full_pose + crossfade ke modular (transisi-berkaki-empat), belum rig berkaki empat berartikulasi penuh.
- Segmen ekor menyambung + occlusion sandaran untuk ekor dari persembunyian: belum ada.
- Rig modular penuh Naoki: belum ada; set ini memakai karakter binatang full-rig.
- Referensi masking siluet hanya untuk kategori dengan frame sumber tersedia (idle, sofa, wajah, gestur, sembunyi, kamera); jalan/lari, lompat, bermain belum ada strip frame episode.
