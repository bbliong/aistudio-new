# Popo · Latihan Tentara (mode army)

Lapangan latihan pagi: dinding karung pasir, papan target, tenda, tiang bendera.
Pemeran berlatih jadi tentara dengan senapan mainan berujung oranye; tembakan dan
ledakan hanya imajiner (kilatan + garis angin), tanpa audio, teks mengikuti mulut.

Dibuat mengikuti pola `popo-kungfu.html`: HTML tipis + JSON koreografi
(`popo-army.json`) + pose IK/ekspresi (`army-pose.js`) + klip pustaka
`halo_meshy_all_anims` yang di-blend (`army-motion.js`) + kostum shader
(`army-costume.js`) + panggung prosedural (`army-stage.js`).
Parameter URL sama: `?character=cupi_tekstur&costume=off` (kostum `army` bawaan,
`off` tanpa baju; senapan tetap dipegang). `&t=<detik>` membuka frame tertentu.

## Sumber gerak

| Beat | Klip | Penyesuaian |
| --- | --- | --- |
| Semangat & Bangga | Gesture_with_Hand_on_Gun | Tangan IK memegang senapan diagonal di dada |
| Fokus & Serius | Rifle_Aim_Turn_Right | Senapan ke bahu, satu mata menyipit |
| Terkejut & Panik | Gunshot_Reaction + Roll_Behind_Cover | Ledakan imajiner, guling taktis ke penghalang |
| Cemas & Tegang | Kneeling_Reload | Berjongkok di balik karung pasir, melirik ke atas |
| Marah & Berani | Walk_Forward_While_Shooting | Bangkit, menembak balas, kilatan moncong |
| Lelah & Sedih | Catching_Breath | Senapan diturunkan, tangan menyeka keringat |
| Lega & Optimis | Lower_Weapon_Look_Raise + Victory_Cheer | Senapan disampirkan di bahu |

Senapan mengikuti posisi tangan asli tiap frame (`hands`), diturunkan satu
tangan saat lelah (`low`), lalu disampirkan vertikal di bahu (`sling`) —
jadwalnya di field `rifle` JSON. Pose genggam asimetris per sisi ada di
`army-pose.js` (`carry/aim/cover/fire/wipe/sling/panic`).

| Cut | Detik | Kamera | Aksi | Ekspresi |
| --- | --- | --- | --- | --- |
| A01 · Semangat & Bangga | 0–10 | Lebar mendekat | Berdiri tegap, senapan di dada | Senyum yakin, mata berbinar |
| A02 · Fokus & Serius | 10–20 | Tiga perempat lalu medium | Senapan ke bahu, membidik | Satu mata menyipit, datar tajam |
| A03 · Terkejut & Panik | 20–29 | Geser saat ledakan | Tiarap, guling taktis | Mata membelalak |
| A04 · Cemas & Tegang | 29–39 | Medium rendah | Berjongkok di balik karung pasir | Napas terengah, melirik ke atas |
| A05 · Marah & Berani | 39–49 | Medium lalu lebar | Bangkit setengah, menembak balas | Alis menukik, rahang mengeras |
| A06 · Lelah & Sedih | 49–59 | Medium mendekat | Senapan turun, seka keringat | Bahu merosot, menunduk |
| A07 · Lega & Optimis | 59–70 | Lebar lalu medium | Senapan disampirkan, tegak lagi | Senyum hangat bangga |
