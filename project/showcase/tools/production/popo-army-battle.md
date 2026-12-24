# Pertempuran Tentara (mode army, 2 karakter)

Dua kucing tentara saling menembak dengan senapan mainan berujung oranye di
celah hutan sore: dua dinding karung pasir berhadapan, peti tengah sebagai cover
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
| B01 · Berhadapan | 0–8 | Kiri bangga sesumbar, kanan membidik dari cover-nya | Push-in lambat mendekat, lalu over-shoulder kiri dekat |
| B02 · Serangan Pertama | 8–18 | Kiri maju sambil menembak, kanan panik berlindung di balik karung pasir (Kneeling_Reload) | Mengikuti penyerang, cut close-up yang bersembunyi, lebar rendah |
| B03 · Tembakan Balas | 18–26 | Kanan bangkit maju menembak balas, kiri terkejut lalu guling taktis mundur ke cover | Over-shoulder kanan, mengikuti guling kiri, medium kanan |
| B04 · Duel dari Cover | 26–36 | Bergantian muncul dari balik karung pasir: tembak, tunduk reload, balas | Over-shoulder kiri, close-up reload, over-shoulder kanan |
| B05 · Guling ke Tengah | 36–44 | Kiri guling pindah ke peti tengah sambil ditembaki, lalu membalas dari tengah; kanan panik | Mengikuti guling rendah, over-shoulder kiri, close-up kanan |
| B06 · Serangan Terakhir | 44–52 | Jeda hening, kanan maju serangan terakhir, tembakan penutup dua arah, dua-duanya kelelahan menyeka keringat | Close-up push-in hening, lebar menyapu, medium dua-duanya lelah |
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

## Dramatisasi sinematik & hutan (25 Des 2026)

Medan kini celah hutan sore: kabut hangat (`scene.fog`), matahari miring
keemasan + rim, berkas cahaya semu dari celah tajuk, serbuk sari/serangga
beterbangan, daun jatuh, lantai hutan berlumut + daun gugur, semak, batu,
rumpun rumput. Karung pasir/peti/tenda/bendera tetap di tengah-latar; pohon
hanya di perimeter & latar plus dua pohon framing tepi depan (tajuk tinggi
di atas kepala aktor) supaya tidak menutupi aktor/kamera.

Sinematik: letterbox bar masuk di pembuka dan membuka lagi di penutup,
vignette halus + grade hangat, goyangan kamera menguat sesaat tiap tembakan,
kilatan cahaya (point light + glow) di moncong saat menembak, pembuka
push-in lambat lebih dekat sebelum tembakan pertama, jeda hening
±44,4–45,9 dtk (close-up push-in, tanpa dialog/tembakan) sebelum serangan
terakhir, dialog penutup lebih hangat ("Kau lawan paling hebat, kawan!" /
"Besok kita main lagi, janji!"). Total tetap 58 detik, caption-mulut sinkron,
parameter URL `character`/`enemy`/`costume`/`t` tetap jalan.

### Slot aset pohon GLB (Meshy)

Pohon utama adalah GLB Meshy asli `assets/forest-tree.glb` (±3,1 MB,
stylized cartoon tree, digenerate via API Meshy 30 kredit pada 25 Des 2026;
kredit terbatas — jangan generate ulang tanpa perlu). Pohon prosedural
menjadi pelengkap ring jauh dan fallback penuh bila GLB hilang/gagal dimuat.
Untuk mengganti pohonnya dengan GLB lain:

1. Taruh file GLB pohon di folder ini dengan nama persis
   `assets/forest-tree.glb`
   (path lengkap: `project/showcase/tools/production/assets/forest-tree.glb`).
2. Muat ulang halaman. Stage memuat file itu via `GLTFLoader`; bila berhasil,
   pohon GLB di-clone ke posisi hutan utama dengan variasi skala/squash/
   rotasi/tint per pohon (pohon prosedural ring jauh + semak/batu/rumput
   tetap sebagai pelengkap). Skala otomatis dari bounding box: tinggi pohon
   dinormalisasi ke tinggi target tiap posisi (5,4–8,6 m), pusat XZ dan alas
   pohon ditaruh tepat di tanah — jadi GLB pohon ukuran berapa pun langsung
   pas tanpa edit kode.
3. Bila file tidak ada/gagal dimuat, hutan prosedural tampil seperti biasa
   (cek `window.__forestSource`: `"glb"` atau `"procedural"`).

Satu GLB dipakai untuk semua pohon (variasi dari skala/rotasi). Pohon dengan
tajuk lebar akan terasa lebih rapat; pohon pinus ramping lebih terbuka.
