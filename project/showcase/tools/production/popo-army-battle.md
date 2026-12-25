# Pertempuran Tentara (mode army, 2 karakter)

Dua kucing tentara saling menembak dengan senapan mainan berujung oranye di
celah hutan sore yang luas: dua dinding karung pasir berhadapan jauh
(x=±4,6, masing-masing ada celah lane untuk lewat), peti tengah sebagai cover
perebutan, peti kiri & gugus drum kanan sebagai cover antara, karung pasir
rendah tengah-depan untuk dilompati, ban bekas, tenda, tiang bendera
merah-putih. Kedua aktor banyak berlari, berguling, melompat, dan
merangkak antar-cover. Tembakan dan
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
posisi/arah hadap tiap aktor dianimasikan dari trek `pos` JSON
(`[detik,x,z,rotY,y?]`; `y` opsional = ketinggian lompat), klip gerak tetap
in-place.

## Alur adegan (68 detik)

| Cut | Detik | Aksi | Kamera |
| --- | --- | --- | --- |
| B01 · Berhadapan | 0–8 | Kiri bangga sesumbar, kanan membidik dari cover-nya | Low hero push-in, orbit wajah kiri, over-shoulder kanan, whip pan, push-in countdown |
| B02 · Serangan Pertama | 8–19 | Kiri lari menembak lewat celah lane, guling ke depan, lari lagi ke peti tengah; kanan guling tiarap lalu merangkak ke drum, reload tiarap | Tracking rendah lari, bullet-cam ke cover kanan, reaksi orbit, orbit guling, over-shoulder bidik, crane taktis |
| B03 · Tembakan Balas | 19–29 | Kanan lari menembak balas, guling ke peti tengah; kiri lompat mundur, guling mundur, merangkak pulang ke dindingnya | Whip pan, tracking kanan, bullet-cam balas, orbit guling mundur, over-shoulder, arc crane |
| B04 · Duel dari Cover | 29–40 | Bergantian menembak/reload; kiri guling menyamping + merangkak di dindingnya, kanan guling lalu melompat karung pasir rendah | Over-shoulder rapat, reaksi close, whip pan, dolly lateral foreground karung, tracking lompat |
| B05 · Perebutan Tengah | 40–50 | Kiri lari, melompati peti kiri, guling ke peti tengah, menembak; kanan guling tiarap lalu merangkak jauh pulang ke dindingnya | Tracking lari, orbit lompat peti, foreground peti tengah, over-shoulder, tracking merangkak pulang |
| B06 · Serangan Terakhir | 50–61 | Jeda hening, kanan menyerbu lari + melompati drum + guling masuk, kiri guling/lompat menghindar, tembakan penutup, dua-duanya kelelahan menyeka keringat | Close-up orbit push-in hening, tracking serbu, orbit guling/lompat, over-shoulder tembakan akhir, orbit lelah |
| B07 · Seri & Lega | 61–68 | Senapan disampirkan di bahu, berjalan bertemu di tengah, tertawa lega | Orbit mengelilingi pertemuan, crane pullback diagonal |

Kamera adalah shot-list film di field `camera` JSON (42 shot sinematik 3D,
25 Des 2026 atas penilaian user bahwa POV lama flat seperti 2D — semua shot
lama di z=+8..15 menghadap lurus sumbu tempur X dengan FOV tele tetap 36
sehingga ruang termampat seperti side-scroller). Sekarang kamera kebanyakan
DEKAT dan diagonal/searah sumbu tempur supaya kedalaman terasa: tracking
rendah mengikuti lari, orbit polar mengelilingi aktor yang guling/lompat/
merangkak, over-shoulder rapat membidik (lawan jauh di kedalaman frame),
bullet-cam menyusuri arah tembak ke cover lawan, whip pan antar petempur,
low angle heroik, crane/high angle taktis sesekali, zoom punch reaksi,
dutch angle/roll, handheld shake menguat saat baku tembak. Cut baku tembak
rapat (≤2,5 dtk/shot), jeda hening tetap close-up push-in, penutup orbit
pertemuan + crane pullback diagonal. Titik kamera mutlak atau relatif aktor
(`off:[maju,atas,samping]`, `polar:[jarak,tinggi,derajat dari arah hadap]`
0=depan wajah/180=belakang bahu, `chest` sasaran pandang); opsi shot ke-7
`{fov:[awal,akhir],roll:[awal,akhir],ease:linear|in|out|whip,shake}` —
FOV lebar 48–65 aksi (parallax foreground pohon/karung pasir/peti lewat di
depan kamera), sempit 38–45 over-shoulder/close-up. Interpolasi polar
sesama aktor mengorbit melengkung sejati, bukan chord lurus.

Tembakan ada di field `shots` JSON: `[detik, penembak, x, y, z titik kena]`.
Titik kena di karung pasir/peti/drum bila lawan berlindung, di tanah dekat
kaki bila lawan bergerak/terbuka. `impacts` per aktor (flinch) diturunkan
dari tembakan lawan.

## Sumber gerak

Klip yang sama terverifikasi ada di katalog `halo_meshy_all_anims` semua
karakter cast (dicek 25 Des 2026, tidak ada yang hilang di 11 karakter):
`Gesture_with_Hand_on_Gun`, `Rifle_Aim_Turn_Right`, `Gunshot_Reaction`,
`Kneeling_Reload`, `Catching_Breath`, `Victory_Cheer`, `Walking`, plus gerak
baru arena luas — lari: `Run_and_Shoot` (loop); guling: `Roll_Dodge`,
`Roll_Dodge_1`; lompat: `Jump_Over_Obstacle_inplace`,
`Jump_Over_Obstacle_1_inplace`, `Back_Jump_inplace`; merangkak:
`Crawl_Backward_inplace` (loop, badan rendah menghadap lawan sambil mundur
ke cover berikutnya); reload tiarap: `Prone_Reload`. Klip
`Dive_Down_and_Land` tidak dipakai: trek hips-nya di ketinggian ±2 m
sehingga aktor melayang/berdiri aneh — momen tiarap memakai guling.
Hitungan gerak: kiri 5× guling, 3× lompat, 3× lari, 2× merangkak; kanan
5× guling, 2× lompat, 2× lari, 2× merangkak.
Pose genggam IK `carry/aim/cover/fire/wipe/sling/panic` dari mode army;
senapan mengikuti tangan tiap frame (`hands`), diturunkan satu tangan saat
merangkak/tiarap/lelah (`low`), disampirkan vertikal di bahu (`sling`).
Ekspresi diperkuat di `army-battle-pose.js` (marah menggeram+alis miring
tajam+telinga pipih, panik melotot+mangap+gemetar, fokus menyipit, lelah
manyun, lega tertawa lebar) supaya terbaca di shot lebar.

Kekurangan yang diketahui: genggaman IK pendekatan (tangan dekat senapan,
bukan jari melilit persis), helm bisa melayang saat menunduk dalam, belum ada
audio, loop klip merangkak reset sekejap di sambungan siklus, arah merangkak
memakai klip mundur (badan menghadap lawan) sehingga jalur diagonal terbaca
menyamping sebagian.

Lokomosi (25 Des 2026, perbaikan jalan/lari tidak terbaca): entri motion
Run_and_Shoot/Walking ditandai locomotion:1, loop:true, body:1.
army-motion.js mengembalikan rotasi kaki klip sesudah IK placeFeet
(IK itu menanam kaki ke target diam pose dasar — penyebab utama kaki diam
sementara badan meluncur), menanam kaki terendah ke tanah, dan me-loop
siklus penuh klip (20/31 frame) bukan potongan 18/29 frame yang melompat
balik. Jumlah siklus per segmen dipilih dari jarak trek (sekitar 0,65-0,84 m
per siklus lari, 0,26-0,35 m per siklus jalan), trek pos segmen lokomosi
bergerak kecepatan tetap (bukan smootherstep berhenti-melesat), dan arah
hadap mengikuti arah gerak. IK kaki tetap penuh untuk pose diam.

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
push-in lebar, jeda hening ±50,2–51,8 dtk (satu-satunya close-up push-in,
tanpa dialog/tembakan) sebelum serangan terakhir, dialog penutup hangat
("Kau lawan paling hebat, kawan!" / "Besok kita main lagi, janji!").
Caption-mulut sinkron, parameter URL `character`/`enemy`/`costume`/`t`
tetap jalan.

## Arena luas & gerak banyak (25 Des 2026)

Atas penilaian user (dramatisasi hampir sempurna, tapi stage terlalu dekat
dan geraknya kurang): arena diperlebar — dinding karung pasir dari x=±2,55
ke ±4,6 dengan celah lane, cover antara baru (peti kiri x≈-2,3, drum kanan
x≈2,4, karung rendah tengah-depan z=2,7), hutan pohon Meshy menyebar
mengikuti arena (framing ±6,7, perimeter sampai |x|≈15, latar z≈-15),
kabut/backdrop/tanah diperjauh, kamera umumnya shot lebar. Koreografi
ditulis ulang 58→68 detik dengan banyak lari/guling/lompat/merangkak kedua
aktor (lihat Sumber gerak) dan ekspresi diperkuat; dramatisasi di atas
dipertahankan persis.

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
   dinormalisasi ke tinggi target tiap posisi (6,0–9,4 m), pusat XZ dan alas
   pohon ditaruh tepat di tanah — jadi GLB pohon ukuran berapa pun langsung
   pas tanpa edit kode.
3. Bila file tidak ada/gagal dimuat, hutan prosedural tampil seperti biasa
   (cek `window.__forestSource`: `"glb"` atau `"procedural"`).

Satu GLB dipakai untuk semua pohon (variasi dari skala/rotasi). Pohon dengan
tajuk lebar akan terasa lebih rapat; pohon pinus ramping lebih terbuka.

Rolling (25 Des 2026, perbaikan guling di tempat): klip Roll_Dodge/
Roll_Dodge_1 library memang in-place (trek hips X/Z persis 0, hanya Y),
jadi perpindahan harus dari trek pos scene — bukan stage sempit. Trek lama
hanya 0,7-1,8 m smootherstep berhenti di kunci tengah dengan arah hadap
sering menyamping dari arah guling, dan IK placeFeet meredam putaran hips
(slerp .52) + menanam kaki + kepala dilawan putarannya, sehingga terbaca
jungkir di tempat. Sekarang entri roll ditandai roll:1, body:1:
army-motion.js mengembalikan rotasi hips/spine/kaki klip penuh sesudah IK
(tanpa penanaman kaki terendah) dan counter-rotate kepala dimatikan selama
roll; trek pos roll hanya kunci awal/akhir berjarak 2,2 m (Roll_Dodge
2,7 m, sekitar satu putaran badan) bergerak kecepatan tetap, arah hadap =
arah guling, mendarat di cover berikutnya. Satu shot kamera (44,4-46,4)
dimundurkan supaya jalur roll kanan yang lebih panjang tidak menutup frame.
