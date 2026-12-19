# Kartu Tugas — ROMBAK TOTAL model Naoki agar cocok character sheet Bluey

Tanggal: 16 Des 2026. Koordinator: babaliong. Pelaksana: OpenCode opencode-go/glm-5.3#high
(Codex 5 jam terpakai 94% reset 18:07 WIB, AGY mingguan sisa 9%; routing turun ke OpenCode).
Worktree: ~/project/aistudio-new-shorts, branch feature/shorts-pipeline, HEAD awal 2b5d7c9.
Live: https://studio.bbliong.io/ — Naoki live SUDAH dikembalikan koordinator ke model lama
(Naoki v2 pastel) karena user menilai model baru jelek, malah bagusan sebelumnya.

## Putusan user (14:36 WIB)

- "jelek hasilnya", "Semuanya, rombak total", "malah bagusan yang sebelumnya".
- Model hasil commit 798f7fb..ab66eb0 DITOLAK secara visual: wajah kotak/kaku, rambut gumpalan
  hitam tak beraturan garis rambut rendah tak rata, telinga besar menonjol, mata terasa ditempel,
  badan kurus kaku. Angka tes hijau tidak cukup; tampang adalah syarat utama.

## Patokan visual WAJIB

references/naoki/naoki-bluey-sheet.webp — character sheet yang disetujui user:
kepala besar bulat pipi chubby, rambut siluet hitam-biru jambul tegas garis rambut melengkung rapi,
mata oval putih besar pupil hitam menyatu wajah, hidung lengkung kecil, telinga kecil sederhana,
blush pink flat, badan mungil chubby, kaus biru lis oranye, popok putih, tangan 4 jari, kaki sederhana.
Profil samping hidung manusia kecil, bukan moncong.

## Tugas

1. Rombak model Naoki showcase (generator blender/tools/naoki_showcase/ boleh ditulis ulang)
   sampai siluet + wajahnya benar-benar mendekati sheet. Pendekatan bebas: bentuk mesh baru,
   proporsi, material flat, outline — yang dinilai hasil visualnya.
2. Pertahankan fungsi yang sudah jalan: 71 gerakan + 5 ekspresi ekstrem 3 fase + viseme + Dance,
   katalog capabilities jujur. Jangan regresi Popo/Cupi (heterokromia biru/putih), default
   12fps mati, outline 1.5.
3. GERBANG VISUAL: buat contact sheet berdampingan sheet acuan vs render Naoki baru
   (depan full, close-up wajah, profil, tertawa, menangis) di .agent-handoff/naoki-rombak/.
   Iterasi sendiri minimal 3 putaran perbaikan visual sebelum menyatakan siap.
   JANGAN aktifkan model baru di katalog live sebelum koordinator menyetujui contact sheet;
   tulis status "SIAP REVIEW VISUAL" + path contact sheet di PROGRESS, commit+push kode/aset
   boleh, tetapi katalog live tetap Naoki lama sampai persetujuan koordinator.
4. Tes: blender/test 37/37, showcase.test lolos, lint/build sejauh bisa.
5. Update PROGRESS tiap milestone. Jangan commit .agent-handoff/.

## Batas

- Disk sempit (±1-2,6 GB): jangan npm install besar/render video panjang, bersihkan frame.
- Jangan sentuh worktree utama dan Caddy.
- Bila kena limit: berhenti rapi, PROGRESS lengkap. Fallback koordinator: Codex sesudah reset 18:07.

## KOREKSI USER 14:45 WIB — Pertahankan Naoki v2, buat lebih 2D (MENGGANTIKAN rombak model)

User: "saya tuh udah suka dengan yang v2 sekarang tapi rasanya kurang 2d".
Artinya bentuk/identitas Naoki v2 (naoki_2d.glb yang sekarang live) SUDAH disukai.
JANGAN rombak bentuk/modelnya dan jangan kejar sheet sebagai bentuk baru.
Sheet hanya acuan bahasa visual flat-nya. Tugas yang benar:
1. Pertahankan mesh/proporsi/wajah/rambut Naoki v2 persis; ubah RENDERING-nya jadi terasa 2D:
   material unlit/flat pastel, hilangkan gradasi+specular+shading lembut, cel shading keras
   bila perlu, outline cokelat tua seragam seperti kucing Halo, warna diratakan ke palet pastel.
2. Gabungkan dengan fungsi yang sudah terbukti: 71 gerakan + 5 ekspresi ekstrem + viseme + Dance
   di atas model v2 ini (retarget/aset showcase baru boleh, asal bentuk v2 tidak berubah).
3. Gerbang visual tetap: contact sheet sebelum (v2 live sekarang) vs sesudah (v2 flat)
   berdampingan + close-up + profil + tertawa/menangis di .agent-handoff/naoki-rombak/,
   iterasi >=3 putaran, JANGAN aktifkan katalog live sebelum koordinator+user setuju.

## KOREKSI USER 16:10 WIB — Referensi Naoki dari user (PATOKAN BARU)

User mengirim 2 gambar: .agent-handoff/naoki-turnaround-user.png (lembar turnaround resmi)
dan .agent-handoff/naoki-scene-user.png (Naoki bersama Cupi di ruang keluarga).
"perbaikan dari saya buat seperti ini" — Naoki harus seperti gambar itu:
- Hoodie biru #64B5F6 resleting depan, tudung + kerah + manset kuning #FFD54F,
  bidang perut biru muda pucat, popok putih perekat biru, nyeker.
- Rambut cokelat sangat gelap #2D2322 pendek rapi jambul kecil, kulit #FCE4D6,
  blush #FF8A80, mata oval putih pupil hitam besar, alis tebal pendek, hidung lengkung kecil.
- Proporsi bayi mungil kepala besar bulat pipi chubby sesuai turnaround depan/samping/belakang.
- Simpan kedua gambar ke references/naoki/ dan commit sebagai acuan resmi menggantikan sheet lama.
- Pekerjaan flat v2 yang sudah berjalan diteruskan/disesuaikan ke patokan ini;
  contact sheet wajib berdampingan dengan turnaround user.
- Gerbang visual tetap: jangan aktifkan katalog live sebelum koordinator+user setuju.

## KOREKSI USER 16:53 WIB — Lanjut AGY Neon, habiskan kuota, fallback Sonnet 5.5 Medium

User menghentikan GLM. Pelaksana sekarang AGY gemini-4-neon-high walau kuota mingguan
sisa ±9%: habiskan sampai habis. Bila kena limit, koordinator mengganti ke
AGY claude-sonnet-5-5-medium dengan kartu+jurnal yang sama. Lanjutkan dari working tree
GLM yang ada, jangan mulai nol. Patokan tetap turnaround user 16:10 + gerbang visual.

## REVISI KOORDINATOR 18:14 WIB — persetujuan user "Revisi yg menurutmu perlu"

Contact sheet r2 dinilai koordinator; perbaiki sebelum deploy:
1. Blush pipi pink #FF8A80 flat dua sisi, terlihat di depan/close-up/profil.
2. Tudung hoodie kuning #FFD54F nyata jatuh di punggung: terlihat jelas tampak belakang
   dan profil, bukan hanya trim kerah. Boleh tambah geometri sederhana menempel rig.
3. Outline cokelat tua lebih tegas setara kucing Halo (default slider tetap 1.5,
   ketegasan dari material/mask Naoki sendiri).
4. Ekspresi menangis terbaca menangis: air mata flat biru muda + alis sedih,
   beda jelas dari tertawa terpejam. Boleh tambah geometri/morph sederhana.
5. Detail turnaround lain yang hilang: perekat popok biru dua sisi, resleting depan tegas.
Pertahankan bentuk v2, palet, 71 gerakan+ekspresi+viseme. Contact sheet r3 berdampingan
turnaround vs hasil (depan, close-up, profil, belakang, tertawa, menangis).
JANGAN aktifkan katalog live sebelum koordinator+user setuju r3. Tes, commit, push.

## REVISI USER 18:54 WIB — r3 dipilih, perbaiki 5 hal (r4)

User memilih versi r3. Kritik persis user:
1. Dagunya terlalu lebar — persempit/lembutkan rahang-dagu mendekati turnaround
   (pipi tetap chubby, dagu lebih kecil membulat).
2. Matanya terlalu bulat — buat lebih oval vertikal seperti turnaround, bukan lingkaran.
3. Kurang shading bayangan — tambah cel shading bayangan satu langkah keras
   (bawah dagu, sisi badan, bawah tudung/lengan), tetap flat 2D bukan gradasi 3D.
4. Garis batas baju kurang — pertegas garis batas hoodie: resleting, kerah/tudung,
   manset, bidang perut, kelim bawah, batas popok.
5. Warna kulit terlalu putih — hangatkan/gelapkan mendekati #FCE4D6 turnaround
   (r3 terbaca lebih putih dari patokan).
Pertahankan: palet hoodie, blush, tudung kuning, 71 gerakan+ekspresi+viseme, bentuk v2
selain penyesuaian dagu/mata di atas. Contact sheet r4 berdampingan turnaround vs r3 vs r4
(depan, close-up, profil, belakang, tertawa, menangis). JANGAN aktifkan katalog live
sebelum koordinator+user setuju r4. Tes, commit, push. Hapus temp render sendiri (disk sempit).

## REVISI USER 19:14 WIB — r6 wajah (kulit r5 sudah dihangatkan koordinator)

Kulit sudah diubah koordinator SKIN #F4C7A1 + PEACH #E8A47C, aset diregenerasi,
contact_sheet_r5.png. Catatan koordinator: bayangan kulit di dahi tampak belang, haluskan.
Kritik user persis:
1. Mata dibuat seperti mata Cupi yang ada eyelash-nya — tambah bulu mata tegas
   di sudut luar atas tiap mata ala Cupi, tetap oval vertikal.
2. Mata+alis kurang ke atas, jidat jadi terlalu besar — naikkan posisi mata dan alis,
   perkecil bidang jidat (garis rambut/poni turun sedikit atau fitur wajah naik).
3. Dagu sudah bagus — JANGAN ubah dagu r4.
4. Batas pipi chubby kurang terlihat karena rambut menutupi — buka/angkat rambut sisi
   supaya lengkung pipi chubby terbaca, blush tetap.
Pertahankan kulit hangat r5 (haluskan belang bayangan dahi), hoodie, tudung, 71 gerakan.
Contact sheet r6 turnaround vs r5 vs r6. Jangan aktifkan katalog live sebelum user setuju.
Tes, commit, push, bersihkan temp render (disk <1GB).
