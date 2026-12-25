# Perpisahan di Bandara (demo K-Drama)

Satu klip mengalir 76 detik: dua karakter berpisah di ruang tunggu
keberangkatan bandara saat golden hour. Tag `[...]` naskah menjadi arahan
ekspresi/gestur/kamera, tidak diucapkan; dialog tampil sebagai caption
dengan lip-sync mulut bergantian mengikuti teks persis naskah, kontak mata
dijaga antar-beat.

Mengikuti pola `popo-army-battle.html` (dua aktor satu scene) +
`popo-army-solo.html` (emosi sedih, air mata, audio prosedural): HTML tipis
+ JSON koreografi (`popo-airport-farewell.json`) + pose IK/emosi perpisahan
(`airport-pose.js`) + klip pustaka `halo_meshy_all_anims` (`army-motion.js`)
+ panggung bandara prosedural (`airport-stage.js`) + kostum opsional
(`army-costume.js`, **mati secara bawaan**).

Parameter URL: `?character=popo&enemy=ireng&costume=off`
(`character`/`characterA` = yang pergi, `enemy`/`opponent`/`characterB` =
yang mengantar, `costume=army` menyalakan kostum army). `&t=<detik>`
membuka frame tertentu. Bawaan: Popo pergi, Ireng mengantar (kontras warna supaya air mata terbaca),
tanpa kostum.

| Beat | Detik | Kamera | Aksi | Ekspresi |
| --- | --- | --- | --- | --- |
| F01 · Panggilan Boarding | 0–9 | Lebar mendekat, over-shoulder B | A canggung pegang gagang koper, lirik papan jadwal, lalu kontak mata | Senyum tipis dipaksakan |
| F02 · Pura-Pura Kuat | 9–20 | Over-shoulder A, close-up B | B mengangguk, lambaian kecil, tangan terkatup | Senyum lebar, mata berkaca-kaca, bibir bergetar |
| F03 · Jangan Pura-Pura Tersenyum | 20–30 | Lebar melangkah, over-shoulder B | A lepas koper, melangkah dekat, tangan di dada | Pilu, tatapan bersalah |
| F04 · Tangis Pecah | 30–43 | Over-shoulder A, close-up bergantian | B menutup wajah, menunduk, lalu menatap lagi | Air mata jatuh, suara serak (caption) |
| F05 · Pelukan & Janji Pulang | 43–55 | Over-shoulder B, orbit pelukan dua sisi | A usap air mata B, pelukan erat | A berkaca-kaca berbisik, B mata terpejam |
| F06 · Janji, Ya? | 55–62 | Over-shoulder bergantian | Lepas pelukan, B seka air mata, mengangguk | Pasrah |
| F07 · Menjauh ke Gerbang | 62–76 | Lebar slow-motion, pullback | A ambil koper, berbalik menarik koper ke Gerbang 7, berhenti menoleh; B melambai kecil | Senyum sendu |

Panggung prosedural: jendela kaca besar golden hour (langit senja,
matahari rendah, siluet pesawat di landasan yang lepas landas di akhir),
papan jadwal penerbangan gantung (GA 402 Tokyo BOARDING), pintu Gerbang 7
+ tiang antrean, kursi tunggu, kolom, lampu gantung, tanaman, koper latar,
berkas cahaya, debu cahaya, bokeh hangat. Koper A mengikuti tangan kanan
(mode `held`/`stand`/`pull` di JSON); target tangan IK dijaga dalam
jangkauan lengan (±0,63 m dari bahu) supaya tidak tembus badan/koper/
pasangan — pelukan melingkari sisi pasangan, usap air mata hanya sampai
nyaris pipi. Trek `hands` JSON berformat `[detik, poseKiri, poseKanan]`.

Audio prosedural (WebAudio): chime + pengumuman bandara samar ber-echo di
awal dan saat A menjauh, berganti piano sedih minimalis (arpeggio
Am–F–C–G pelan) sejak B menangis. Tombol "Suara" untuk mute. **Belum ada
voice acting** — dialog caption + lip-sync saja; pengumuman bukan suara
manusia, hanya dengung formant teredam.

Kekurangan yang diketahui: genggaman gagang koper pendekatan IK (tangan di
palang gagang, jari tidak melilit persis), usap air mata berhenti nyaris
pipi (bukan kontak persis, demi jangkauan lengan), bokeh adalah ornamen
sprite/overlay bukan depth-of-field optik sejati, jalan menjauh memakai
klip Walking library yang diperlambat trek pos (slow-motion semu).
