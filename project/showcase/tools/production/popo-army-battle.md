# Pertempuran Tentara (mode army, 2 karakter)

Dua kucing tentara saling menembak dengan senapan mainan berujung oranye di
medan latihan: dua dinding karung pasir berhadapan, peti tengah sebagai cover
perebutan, ban bekas, drum, tenda, tiang bendera merah-putih. Tembakan dan
ledakan hanya imajiner (kilatan moncong, garis peluru, semburan debu di titik
kena), tanpa audio, teks Bahasa Indonesia mengikuti mulut pembicara.

Parameter URL: `?character=cupi_tekstur&enemy=ireng&costume=army`
(`character` = petempur kiri, `enemy`/`opponent` = petempur kanan,
`costume=off` tanpa baju, senapan tetap dipegang). `&t=<detik>` membuka frame
tertentu. Bawaan: Cupi (Tekstur) vs Ireng, kostum army dua-duanya.

Mengikuti pola `popo-army.html`: HTML tipis + JSON koreografi
(`popo-army-battle.json`: cuts/transcript/camera/shots + per aktor
pos/hands/body/emotions/motion/impacts/rifle) + pose IK/ekspresi per aktor
(`army-battle-pose.js`, emosi dari jadwal JSON) + klip pustaka
`halo_meshy_all_anims` yang di-blend (`army-motion.js`) + kostum shader
(`army-costume.js`) + panggung prosedural (`army-battle-stage.js`).
Kedua karakter dimuat bersama dalam satu scene Three.js lewat `loadActor`;
posisi/arah hadap tiap aktor dianimasikan dari trek `pos` JSON (maju menyerang,
guling mundur, pindah cover), klip gerak tetap in-place.

## Alur adegan (58 detik)

| Cut | Detik | Aksi | Kamera |
| --- | --- | --- | --- |
| B01 · Berhadapan | 0–8 | Kiri bangga sesumbar, kanan membidik dari cover-nya | Lebar, lalu over-shoulder kiri |
| B02 · Serangan Pertama | 8–18 | Kiri maju sambil menembak, kanan panik berlindung di balik karung pasir (Kneeling_Reload) | Mengikuti penyerang, cut close-up yang bersembunyi, lebar rendah |
| B03 · Tembakan Balas | 18–26 | Kanan bangkit maju menembak balas, kiri terkejut lalu guling taktis mundur ke cover | Over-shoulder kanan, mengikuti guling kiri, medium kanan |
| B04 · Duel dari Cover | 26–36 | Bergantian muncul dari balik karung pasir: tembak, tunduk reload, balas | Over-shoulder kiri, close-up reload, over-shoulder kanan |
| B05 · Guling ke Tengah | 36–44 | Kiri guling pindah ke peti tengah sambil ditembaki, lalu membalas dari tengah; kanan panik | Mengikuti guling rendah, over-shoulder kiri, close-up kanan |
| B06 · Serangan Terakhir | 44–52 | Kanan maju serangan terakhir, tembakan penutup dua arah, dua-duanya kelelahan menyeka keringat | Lebar menyapu, medium dua-duanya lelah |
| B07 · Seri & Lega | 52–58 | Senapan disampirkan di bahu, bertemu di tengah, tertawa lega | Lebar menarik mundur |

Kamera adalah shot-list film di field `camera` JSON (18 shot): tiap shot
berpindah dengan cut keras, titik kamera mutlak atau relatif aktor
(`off:[maju,atas,samping]` untuk follow/over-shoulder/close-up, `chest` untuk
sasaran pandang), ditambah goyangan tangan halus.

Tembakan ada di field `shots` JSON: `[detik, penembak, x, y, z titik kena]`.
Titik kena di karung pasir bila lawan berlindung, di tanah dekat kaki bila
lawan terbuka, di peti tengah saat cover tengah diperebutkan. `impacts` per
aktor (flinch) diturunkan dari tembakan lawan.

## Sumber gerak

Klip yang sama terverifikasi di katalog semua karakter:
`Gesture_with_Hand_on_Gun`, `Rifle_Aim_Turn_Right`, `Gunshot_Reaction`,
`Roll_Behind_Cover`, `Kneeling_Reload`, `Walk_Forward_While_Shooting`,
`Catching_Breath`, `Lower_Weapon_Look_Raise`, `Victory_Cheer`.
Pose genggam IK `carry/aim/cover/fire/wipe/sling/panic` dari mode army;
senapan mengikuti tangan tiap frame (`hands`), diturunkan satu tangan saat
lelah (`low`), disampirkan vertikal di bahu (`sling`).

Kekurangan yang diketahui: genggaman IK pendekatan (tangan dekat senapan,
bukan jari melilit persis), helm bisa melayang saat menunduk dalam, belum ada
audio, kaki meluncur halus saat trek posisi bergerak lebih cepat dari langkah
klip jalan.
