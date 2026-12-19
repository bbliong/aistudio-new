# Katalog 200 — Master Gabungan

Katalog `KATALOG-200-GERAKAN-EKSPRESI.md` (200 item) sudah digabungkan ke
master yang ada, bukan file lepas:

| File | Isi K200 | Action lama |
|---|---|---|
| `blender/characters/popo/Popo.blend` | A01–A50 kucing, C01–C50 kartun anak, D01–D50 ekspresi (150) | 71 `AN_Popo_*` utuh |
| `blender/characters/naoki/Naoki.blend` | B01–B50 bayi, D01–D50 ekspresi `_Naoki` (100) | 5 lama utuh |
| `blender/library/Katalog200_Master.blend` | Satu file pustaka gabungan Popo (kiri) + Naoki (kanan), 250 Action K200 | 71 Popo + 1 Naoki terbawa append |

Penamaan: `K200_<kategori><nomor>_<NamaGerakan>`, durasi 48–72 frame @24fps,
mulai dan berakhir netral. Tiap Action membawa custom property
`katalog200_nama/deskripsi/properti/kelayakan`.

## Cara pakai

1. Buka master atau pustaka gabungan, pilih armature karakter
   (`ARM_Popo` / `ARM_Naoki`).
2. Di Action Editor / Dope Sheet pilih Action `K200_...`, putar frame 1–akhir.
3. Properti sederhana (bola, kotak, bantal, papan, tongkat, mangkuk, mainan)
   ada di collection `Katalog200 • Properti`, `hide_render` saat parkir dan
   dimunculkan oleh Action-nya di pose utama.
4. Ekspresi Popo jalan dari properti wajah tulang `Head`
   (Smile/Grin/Laugh/Frown/Quiver/Snarl/Smirk/Mouth A–TD) yang menggerakkan
   morph mulut lewat driver; cukup pasang Action di armature.

## Generator

- `blender/tools/build_katalog200.py -- A|B|C|D` — bangun per kategori ke master.
- `blender/tools/build_katalog200_library.py` — bangun pustaka gabungan dari master.
- `blender/tools/verify_katalog200.py -- <blend...>` — hitung Action per kategori.
- `blender/tools/qa_katalog200.py` — render sampel QA.

## Batasan jujur

- Pose prosedural dari deskripsi katalog (pose kunci + variasi), bukan
  hand-keyed per klip; kualitas akting di bawah 71 klip lama.
- Item "perlu rig tambahan" (jalan/lari empat kaki, merangkak, sepeda/skuter)
  dikerjakan pendekatan terbaik rig sekarang (pose quadruped/ayun kaki),
  bukan rig empat kaki sungguhan.
- Item "perlu morph baru" (mata membesar, pipi memerah, lidah keluar, dll.)
  didekati morph/properti yang ada; tidak ada morph baru yang dibuat.
- Properti bentuk primitif sederhana dan posisinya generik di depan karakter,
  belum terikat tangan (tidak ada constraint Child Of).
- Partner tidak dibuatkan karakter kedua di master; pose mengarah ke partner
  khayalan. Di pustaka gabungan partner bisa memakai karakter satunya.
- Ekspresi Naoki terbatas morph yang ada (tawa/kedip/pejam) + kepala/alis/lengan.
- Showcase tidak berubah: ekspor showcase hanya mengambil 71+5 klip lama,
  properti K200 `hide_render` sehingga tidak ikut GLB. Tes showcase 32/32.
