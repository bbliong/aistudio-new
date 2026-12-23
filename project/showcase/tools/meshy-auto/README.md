# Meshy Auto Batch Exporter (Playwright)

Otomasi Playwright untuk model **Naoki (`naoki_remesh_meshy`)** di Meshy Workspace → Animate:

1. Tambah **14 animasi** preset ke model (urutan library, batch per 14).
2. Export **Semua Ditambahkan** → **glb**, template **Mixamo**, **File tunggal ON** → unduh lokal ke `downloads/naoki_meshy_bXX_001-014.glb`.
   - Google Drive opsional lewat `--sink drive` atau `--sink both` (fitur *Simpan ke → Google Drive* milik Meshy).
3. Hapus 14 animasi batch itu dari model.
4. Lanjut ke 15–28, 29–42, dst. sampai habis.

**Mode default: API-driven (cepat).** Tambah/verifikasi/hapus memakai REST Meshy
(`POST/DELETE /meshyd-api/web/v2/tasks/<id>/animation-actions`) dengan token
Bearer yang ditangkap dari browser — tanpa klik kartu, tanpa refresh halaman.
Satu batch penuh (tambah 14 + export GLB ±35 MB + hapus 14) selesai ±2 menit.
Peta *selection ID* per kartu diparse otomatis dari chunk JS aplikasi
(`animationSelection`) dan disimpan ke `state/preset-map.json`; kartu kembar
basis/`_inplace` yang berbagi preview webm sama dipetakan urut (diverifikasi
dengan klik asli: Backflip→452 lalu 601, walking_2→566 lalu 692,
BackLeft_run→606). Verifikasi tiap batch membandingkan daftar action di server
(GET task). Pakai `--ui-mode` bila perlu kembali ke alur klik UI lama (lambat).

Profil Chrome persisten disimpan di **`.chrome-profile/`** (gitignored), jadi login Meshy cukup sekali.

## Instalasi

```powershell
cd rig-gambar\tools\meshy-auto
npm install
```

Butuh Node.js 20+ dan Google Chrome terpasang (script memakai `channel: 'chrome'`, tanpa download Chromium).

## 1) Login sekali (profil tersimpan)

```powershell
npm run login
```

Jendela Chrome akan terbuka ke halaman Meshy Workspace. Login manual di jendela itu (Google / kode email / password). Script mendeteksi login otomatis, menyimpan sesi ke `.chrome-profile/` + `state/storage.json`, lalu menutup browser.

> Jangan hapus folder `.chrome-profile/` selama belum selesai — isinya sesi login & Cloudflare clearance. Folder ini tidak ikut ter-commit.

## 2) Bersihkan model (opsional)

```powershell
node auto.mjs --clear-added-only
```

Menghapus semua animasi removable via API (instan). Dua entri built-in model (**Berjalan** / *Walking* dan **Berlari** / *Running*) tidak bisa dihapus dari Meshy dan akan selalu tersisa — itu normal.

## 3) Tes 1 batch dulu (disarankan)

```powershell
node auto.mjs --start-batch 1 --end-batch 1
```

Yang terjadi:

- buka workspace Animate, klik kartu aset Naoki di panel kanan (terkonfirmasi lewat nama model `naoki_remesh_meshy`)
- hapus semua animasi non-built-in via API (clean slate)
- tambah animasi #1–14 via API (`{"animationSelection": <id>}`), verifikasi lewat GET task
- dialog Unduh: `glb`, `Mixamo`, `Semua Ditambahkan`, `File tunggal` ON → unduh lokal ke `downloads/naoki_meshy_b01_001-014.glb`
- hapus animasi batch via API (built-in Berjalan/Berlari tetap tersisa)
- state batch tercatat di `state/run-state.json` (`status: done`)

## 4) Jalankan semua batch

```powershell
node auto.mjs
```

Atau rentang tertentu, misal batch 2–5:

```powershell
node auto.mjs --start-batch 2 --end-batch 5
```

Total library saat model terpilih **648 animasi** → 46 batch penuh (644) + 1 batch terakhir berisi 4 animasi (#645–648).

## Opsi CLI

| Opsi | Default | Keterangan |
| --- | --- | --- |
| `--batch-size N` | `14` | Jumlah animasi per batch. |
| `--start-batch N` / `--end-batch N` | `1` / semua | Rentang batch (1-based). `end-batch 0` = sampai terakhir. |
| `--sink both\|local\|drive` | `local` | Simpan lokal (default), Drive, atau keduanya. |
| `--out <dir>` | `./downloads` | Folder file GLB lokal. |
| `--profile <dir>` | `./.chrome-profile` | Folder profil Chrome persisten. |
| `--model <nama>` / `--task-id <id>` | `naoki_remesh_meshy` / `01a291b4-19e6-737d-baf4-c9b3d9d55eab` | Model target di akun Meshy. |
| `--format glb\|fbx` | `glb` | Format export. |
| `--clear-added-only` | off | Hapus semua animasi removable via API lalu keluar. |
| `--ui-mode` | off | Alur lama: tambah/hapus via klik kartu + hover (lambat; fallback bila API berubah). |
| `--no-delete` | hapus aktif | Jangan hapus animasi setelah export. |
| `--no-clear-leftovers` | bersihkan | Jangan bersihkan animasi non-built-in sebelum batch (default dibersihkan). |
| `--fresh` | off | Paksa scrape ulang library + abaikan cache lokal batch. |
| `--dry-run` | off | Hanya baca library & tampilkan rencana batch, tanpa mengubah akun. |
| `--login-only` | off | Login saja lalu keluar. |
| `--headless` | off | Tanpa jendela (Cloudflare biasanya menolak headless; gunakan hanya untuk debug). |
| `--login-timeout-sec N` | `900` | Batas tunggu login manual / OAuth Drive. |
| `--export-timeout-sec N` | `600` | Batas tunggu export lokal. |
| `--save-timeout-sec N` | `900` | Batas tunggu upload Drive. |
| `--retries N` | `2` | Retry per klik tambah/hapus (mode UI). |

## Resume & state

- `state/plan.json` — snapshot daftar library (nama + file aksi + selection ID), rencana batch.
- `state/preset-map.json` — peta preset library (`animationSelection` per klip) hasil parse chunk JS.
- `state/run-state.json` — status tiap batch (`pending/clearing-leftovers/adding/exporting-local/exporting-drive/deleting/done/failed`), file lokal, timestamp.
- Kalau script berhenti di tengah batch, jalankan ulang perintah yang sama: batch yang sudah `done` dilewati; animasi non-built-in dibersihkan via API lalu batch diulang dari tambah. Kalau file lokal batch sudah ada & valid, langkah tambah + export dilewati dan langsung hapus animasi leftover.
- `state/last-network.json` — 120 request API terakhir untuk diagnosa.
- `logs/run-*.log`, `screenshots/` — log lengkap dan screenshot error.

## Catatan

- File lokal dinamai `naoki_meshy_bXX_<awal>-<akhir>.glb`; nama asli dari Meshy dicatat di log.
- Export memakai scope **Semua Ditambahkan**; setiap GLB batch juga berisi 2 animasi built-in (Walking/Berjalan, Running/Berlari) — dedupe saat retarget.
- Library Meshy punya kartu bernama sama (mis. 2× "Backflip") yang memetakan ke klip berbeda (`Backflip` vs `Backflip_inplace`); peta selection ID menangani itu.
- Instruksi Halo/Popo: klip Meshy tetap pack `meshy`, jangan dicampur ke CC0.

## 5) Retarget 648 klip ke rig Naoki

Setelah semua batch `done` (dan `verify.mjs` / `report-glb.mjs` menunjukkan file batch lengkap;
batch 8 & 13 yang kurang klip dilengkapi lewat `node auto.mjs --repair-selections "528,0"` →
`downloads/naoki_meshy_repair_528-0.glb`), jalankan dari root repo:

```powershell
node rig-gambar/tools/retarget_meshy_bulk.mjs --dry-run   # cek sumber & fallback repair
node rig-gambar/tools/retarget_meshy_bulk.mjs             # retarget 648 klip, tulis GLB + manifest
node rig-gambar/tools/build_showcase_manifest.mjs         # rebuild showcase_all_manifest.json
```

- Sumber: 47 GLB batch + 1 GLB repair; `Walking`/`Running` hanya diambil dari batch 4 & 9 sesuai `plan.json`.
- Output: `MESHY_<clipKey>` untuk seluruh 648 kartu di `project/showcase/animations/naoki_showcase_anims.glb`
  (menggantikan 6 klip MESHY lama; klip skeletal lama + morph mulut dipertahankan) dan
  `project/showcase/animations/meshy_manifest.json` (648 entri).
- Retarget memakai matematika yang sama dengan `blender/tools/retarget_meshy.py` (world rest-delta,
  align sumbu tulang, abduct lengan 26° / forearm 10°, Hips in-place dengan detrend drift), tetapi
  berjalan di Node/Three.js (±5 detik) dan idempoten (accessor/bufferView yatim dibuang sebelum append).

## 6) Review GLB mentah (halaman terpisah)

Untuk mengecek file GLB asli hasil unduhan Meshy (belum di-retarget), jalankan server dari `rig-gambar` lalu buka:

```powershell
cd rig-gambar
node tools/serve.mjs --port 4175
# lalu buka http://127.0.0.1:4175/naoki-meshy-raw.html
```

- Halaman membaca indeks `project/showcase/animations/meshy_downloads_index.json` dan memuat GLB langsung
  dari `rig-gambar/tools/meshy-auto/downloads/` (lokal, gitignored, tidak di-commit).
- Ke-48 file (47 batch + `repair_528-0`) bisa dipilih lewat dropdown; semua animasi yang tertanam di file
  (2 bawaan Running/Walking + klip batch) diputar memakai rig Mixamo 34 tulang `mixamorig:*` milik GLB itu sendiri.
- Kolom pencarian mencari klip di batch aktif; jika tidak ada, halaman menyarankan batch lain yang memilikinya.
- Regenerasi indeks setelah menambah/mengganti file unduhan: `node build_downloads_index.mjs` (atau `npm run index`).

## 7) Showcase memakai model RAW unduhan Meshy

Varian **Naoki Meshy** di `showcase-karakter.html` (`?naoki=meshy`) kini memakai model RAW unduhan Meshy,
bukan `naoki_remesh_meshy.glb`. Asetnya dibuat oleh `node rig-gambar/tools/build_meshy_raw_showcase.mjs`
(jalankan dari repo root; butuh file unduhan di `downloads/` dan `build_downloads_index.mjs` sudah jalan):

- `project/showcase/characters/naoki/naoki_meshy_raw.glb` — model unduhan b01 persis (mesh
  `Cute_Big_Head_Baby_Remeshed`, rig auto `SmartRigArmature` 34 tulang `mixamorig:*`, 3 tekstur PNG)
  tanpa animasi.
- `project/showcase/animations/naoki_meshy_raw_anims.glb` — 688 klip untuk rig RAW 34 tulang:
  - 648 klip RAW gabungan 48 unduhan, tiap klip dinamai `MESHY_<clipKey>` supaya sama dengan nama aksi
    showcase yang sekarang (`meshy_manifest.json`); nilai rotasi/posisi asli Meshy tidak diubah (tanpa
    retarget), track konstan yang sama dengan rest pose dibuang agar file tetap ringkas.
  - 30 klip pack **Mixamo** (`AN_Mixamo_*`, sumber rig Naoki 31 tulang) dan 10 klip pack **Monster**
    (`AN_Popo_kaiju_*` / `AN_Popo_dragon_*`, sumber rig Popo halo) yang di-retarget ke rig RAW oleh
    `rig-gambar/tools/retarget_raw_meshy.mjs` (world rest-delta + align arah tulang + Hips in-place).
- `project/showcase/animations/meshy_raw_manifest.json` — manifest (hash, sumber per klip, `packCounts`,
  `retargetedPacks`, default `MESHY_Idle`).

Di showcase, varian ini menampilkan filter **Semua (688) / Mixamo (30) / Meshy AI (648) / Monster (10)**
dengan nama & label yang sama seperti di varian lain. Pack lain yang memakai rig Naoki 31 tulang (Katalog 200,
ActorCore, gerak-*, Dance 192f) tetap hanya tersedia di varian `lama` dan `baru`.

## 8) Download model komunitas dari pencarian ("town", dll.)

`download-town.mjs` mengunduh model komunitas hasil pencarian Meshy (default `town`, `kind=model`)
sebagai GLB ke `downloads/town/` (gitignored) + `downloads/town/manifest.json` (judul, pembuat,
lisensi, jumlah segitiga, ukuran file, URL post). Memakai `.chrome-profile` yang sudah login;
Chrome dibuka terlihat sebentar untuk sesi/Cloudflare, lalu ditutup otomatis.

```powershell
cd project\showcase\tools\meshy-auto
node download-town.mjs --limit 100 --concurrency 3     # Top 100 urut relevansi
node download-town.mjs --limit 20 --search town        # Top 20
node download-town.mjs --limit 100 --list-only         # manifest saja, tanpa unduh
```

- Endpoint: `GET /meshyd-api/web/v1/community/posts/search?locale=id&search=<q>` (20/halaman,
  `nextPageToken` → `pageNum=N&pageToken=...`) dan
  `GET /meshyd-api/web/v2/tasks/<taskId>/asset-url?type=Showcase&format=glb&postId=<postId>`.
- Format didukung: `glb`, `fbx`, `obj`, `usdz`, `stl`, `blend`, `3mf`, `dxf` (`--format`).
- Idempoten/resume: file yang sudah ada & cocok ukuran di manifest dilewati; unduhan ditulis ke
  `.part` lalu di-rename; 4× retry per file. Ringkasan ada di `downloads/town/manifest.json`
  (`summary.done` / `summary.failed`).
- Catatan: pencarian "town" punya 2.700+ hasil dengan rata-rata GLB ±115 MB (total ±300 GB),
  jadi pakai `--limit` sesuai ruang disk.
