# Prajurit Solo — Surat Terakhir (mode army solo)

Satu klip sinematik 66 detik: prajurit sendirian bersembunyi di balik pohon
besar, membaca surat lusuh dari ibunya sambil menangis, meremas surat itu,
lalu melompat keluar menerjang medan tempur berasap. Tag `[...]` naskah
menjadi arahan ekspresi/properti/kamera, tidak diucapkan; dialog tampil
sebagai caption dengan lip-sync mulut mengikuti teks.

Mengikuti pola `popo-army.html`: HTML tipis + JSON koreografi
(`popo-army-solo.json`) + pose IK/emosi sedih (`army-solo-pose.js`) + klip
pustaka `halo_meshy_all_anims` (`army-motion.js`) + kostum army
(`army-costume.js`) + panggung muram (`army-solo-stage.js`, pohon Meshy
`assets/forest-tree.glb` yang sama dengan battle, asap melayang, abu jatuh,
kilatan ledakan jauh). Parameter URL sama:
`?character=cupi_tekstur&costume=army` (`off` tanpa baju), `&t=<detik>`
membuka frame tertentu.

| Beat | Detik | Kamera | Aksi | Ekspresi |
| --- | --- | --- | --- | --- |
| S01 · Tegang & Terengah-engah | 0–10 | Lebar mendekat ke pohon | Duduk bersandar, memeluk senapan | Napas berat gemetar |
| S02 · Sedih & Rindu | 10–21 | Close-up wajah/tangan | Mengeluarkan + membuka surat | Mata berkaca-kaca |
| S03 · Pilu & Lirih | 21–32 | Close-up rapat | Membaca surat | Air mata menetes, bibir bergetar |
| S04 · Patah Hati | 32–43 | Close-up, kepala bersandar | Mata terpejam, bahu bergetar | Menahan tangis |
| S05 · Tegar & Berduka | 43–53 | Close-up tangan meremas | Meremas surat kuat-kuat | Rahang mengeras, tatapan basah |
| S06 · Berani & Pasrah | 53–66 | Tracking wide mengikuti | Surat masuk saku, melompat keluar, lari menembak | Lantang, pasrah berani |

Audio perang prosedural (WebAudio): angin/asap + tembakan dan ledakan jauh,
teredam lowpass + volume kecil saat membaca surat, volume dan frekuensi
penuh saat menerjang. Tombol "Suara" untuk mute. Belum ada voice acting —
dialog caption + lip-sync saja.
