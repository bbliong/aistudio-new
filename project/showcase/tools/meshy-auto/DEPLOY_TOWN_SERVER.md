# Panduan Pasang Aset "Town" Meshy di Server

Dokumen ini untuk diberikan ke OpenCode di server (atau dijalankan manual) saat memindahkan
hasil unduhan model komunitas Meshy pencarian **`town`** (`kind=model`) dari mesin lokal ke server.

> **Update 22 Des 2026 (siang):** unduhan Top 100 **selesai 98/100 file**. Tidak memakai RAR —
> file `.glb` diupload satu per satu langsung dari `downloads/town/`.

---

## 1. Ringkasan status final

- Sumber: `https://www.meshy.ai/id/search/town?kind=model` — **Top 100 urut relevansi**
  (6 halaman pertama, 20 hasil/halaman, dedupe per task).
- Tersimpan di `downloads/town/`: **98 file GLB** (± **9,15 GB**), cocok 100% dengan manifest
  (nama file + `sizeBytes`).
- `manifest.json` berisi 100 item: `status: "done"` = **98**, `status: "error-url"` = **2**.
- 2 model gagal karena API `asset-url` mengembalikan kosong (tidak diizinkan unduh publik):
  - **#85 Pumpkin Whiskers** (`085_Pumpkin_Whiskers.glb`)
  - **#91 Ironclad Vanguard** (`091_Ironclad_Vanguard.glb`)
- Format: **GLB** (glTF 2.0 binary, tekstur tertanam di dalam file).
- Catatan: urutan hasil pencarian Meshy bergeser antara run pagi & siang. Daftar yang dipakai
  adalah **Top 100 terkini** (siang). Duplikat nama lama sudah dihapus; 2 model yang keluar dari
  Top 100 dipindahkan ke `downloads/town-extra/` (opsional, tidak ada di manifest).
- Belum ada file yang di-upload ke mana pun.

Struktur folder:

```text
project/showcase/tools/meshy-auto/
├─ download-town.mjs            # tool unduh GLB (resume-able) — hanya di mesin lokal
├─ download-town-previews.mjs   # tool opsi ringan: thumbnail + galeri HTML
├─ downloads/
│  ├─ town/                     # batch 1 — rank 1-100: 98 .glb + manifest.json + download.log (9,15 GB)
│  ├─ town-batch02/             # batch 2 — rank 101-200: 100 .glb + manifest.json + download.log (13,01 GB)
│  ├─ town-extra/               # 2 model lama yang keluar Top 100 (opsional, 0,39 GB)
│  │  ├─ 032_Hilltop_Fortress_at_Dusk.glb
│  │  └─ 046_city_diorama_model.glb
│  └─ town-preview/             # (opsional) manifest 1.317 model + generator galeri
└─ .chrome-profile/             # JANGAN dibawa/di-upload — berisi sesi login Meshy
```

Yang dibawa ke server: **isi `downloads/town/`** (98 `.glb` + `manifest.json`; `download.log`
opsional). Jangan pernah meng-upload `.chrome-profile/`.

### Field penting di `downloads/town/manifest.json`

```json
{
  "version": 1,
  "search": "town",
  "kind": "model",
  "format": "glb",
  "summary": { "requested": 100, "done": 98, "failed": 2 },
  "items": [
    {
      "index": 1,
      "postId": "01a11c40-...", "taskId": "01a11c3d-...",
      "name": "Crown City Square", "author": "ashishjena376",
      "license": "cc0", "triangles": 2311526, "vertices": 1280806,
      "postUrl": "https://www.meshy.ai/id/posts/...",
      "thumbnailUrl": "https://cdn.meshy.ai/...",
      "stats": { "views": 351, "downloads": 20, "likes": 6, "remixes": 1 },
      "file": "001_Crown_City_Square.glb",
      "sizeBytes": 79231821, "status": "done"
    }
  ]
}
```

- `status`: `done` = file ada di folder; `error-url` = tidak bisa diunduh publik.
- `file` + `sizeBytes` untuk verifikasi integritas setelah upload.

---

## 2. Prasyarat server

- Web server statis: **Nginx**, **Apache**, atau Node.js (`npx serve` / `http-server` / Express).
- Ruang disk: **± 9,2 GB** untuk 98 file.
- Akses tulis ke folder tujuan (contoh `/srv/meshy-town` atau `/var/www/meshy-town`).
- Tidak perlu Chrome / Playwright / akun Meshy di server — tool unduh hanya dipakai di mesin lokal.

---

## 3. Memindahkan file ke server

### Opsi A — upload manual satu per satu ke Google Drive

1. Upload isi folder `project/showcase/tools/meshy-auto/downloads/town/` ke Google Drive
   (bisa dibuatkan folder `MeshyTown/town`): 98 file `.glb` + `manifest.json` + `download.log`.
2. Di server, unduh folder tersebut ke `/srv/meshy-town/` (via `rclone copy`, `gdown`, atau unduh
   manual lewat browser lalu pindahkan).
3. Pastikan `manifest.json` sejajar dengan file `.glb`:

```bash
sudo mkdir -p /srv/meshy-town
ls /srv/meshy-town/*.glb | wc -l        # harus 98
ls -lh /srv/meshy-town/manifest.json
```

### Opsi B — rsync / scp langsung dari mesin lokal

```bash
rsync -avh --progress \
  project/showcase/tools/meshy-auto/downloads/town/ \
  user@IP_SERVER:/srv/meshy-town/
```

(rsync mendukung resume; kalau putus tinggal jalankan ulang perintah yang sama.)

---

## 4. Menyajikan di web server

### 4a. Nginx (disarankan untuk produksi)

```nginx
# /etc/nginx/sites-available/meshy-town
server {
    listen 80;
    server_name example.com;

    location /town/ {
        alias /srv/meshy-town/;
        autoindex on;                       # opsional: daftar file
        types {
            model/gltf-binary glb;
        }
        default_type application/octet-stream;
        add_header Cache-Control "public, max-age=86400";
        add_header Access-Control-Allow-Origin "*";   # jika GLB di-fetch dari domain lain
        sendfile on;
    }
}
```

```bash
sudo ln -s /etc/nginx/sites-available/meshy-town /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
# akses: http://IP_SERVER/town/001_Crown_City_Square.glb
#        http://IP_SERVER/town/manifest.json
```

### 4b. Apache

```apache
Alias /town/ /srv/meshy-town/
<Directory /srv/meshy-town/>
    Options +Indexes
    Require all granted
    AddType model/gltf-binary .glb
    Header set Access-Control-Allow-Origin "*"
</Directory>
```

### 4c. Node.js cepat (tanpa konfigurasi)

```bash
npx serve /srv/meshy-town -l 8080
# atau
npx http-server /srv/meshy-town -p 8080 --cors
```

### 4d. Memakai server repo `project/showcase` (mode lokal/dev)

```bash
cd project/showcase
node tools/serve.mjs --port 4175
# URL GLB: http://127.0.0.1:4175/tools/meshy-auto/downloads/town/<nama>.glb
# Manifest: http://127.0.0.1:4175/tools/meshy-auto/downloads/town/manifest.json
```

Catatan: `downloads/` ada di `.gitignore`, jadi build Vite (`npm run build`) tidak menyalin folder
ini otomatis — untuk produksi pakai Nginx/Apache di atas atau salin manual ke folder public.

---

## 5. Verifikasi setelah pasang

```bash
# 1) jumlah file & total ukuran
ls /srv/meshy-town/*.glb | wc -l     # harus 98
du -sh /srv/meshy-town               # ± 9,2 GB

# 2) manifest vs file di disk (Node.js 18+)
node -e '
const fs=require("fs"), p=require("path"), dir="/srv/meshy-town";
const m=JSON.parse(fs.readFileSync(p.join(dir,"manifest.json"),"utf8"));
let ok=0, miss=[], mismatch=[];
for (const it of m.items) {
  if (it.status === "error-url") continue;
  const f=p.join(dir, it.file||"");
  if (!fs.existsSync(f)) { miss.push(it.index); continue; }
  ok++;
  if (it.sizeBytes && fs.statSync(f).size !== it.sizeBytes) mismatch.push(it.file);
}
console.log({ items:m.items.length, filesOk:ok, missing:miss.length, sizeMismatch:mismatch.length });
'
# harus: { items: 100, filesOk: 98, missing: 0, sizeMismatch: 0 }

# 3) uji HTTP (ganti dengan nama file nyata)
curl -sI http://IP_SERVER/town/001_Crown_City_Square.glb | grep -iE "HTTP/|content-type|content-length"
# harus: HTTP/1.1 200 OK, Content-Type: model/gltf-binary
curl -s http://IP_SERVER/town/manifest.json | head -c 200
```

Checklist:
- [ ] `manifest.json` dan semua `.glb` ada di folder yang sama.
- [ ] Jumlah file di disk = jumlah item `status: "done"` di manifest (**98**).
- [ ] `Content-Type` untuk `.glb` = `model/gltf-binary`.
- [ ] Ukuran file tidak 0 dan cocok dengan `sizeBytes`.
- [ ] Bisa diakses dari URL publik/HTTPS yang diinginkan.

---

## 6. Opsional: 2 model `town-extra` & tool unduh

`downloads/town-extra/` berisi 2 model yang sebelumnya sempat masuk Top 100 pagi hari tapi
keluar dari Top 100 siang (tidak ada di `manifest.json`):
`032_Hilltop_Fortress_at_Dusk.glb` dan `046_city_diorama_model.glb`. Boleh diupload terpisah
atau diabaikan.

Tool unduh (`download-town.mjs`) hanya untuk mesin lokal (butuh Chrome + sesi login Meshy di
`.chrome-profile`). Catatan penting: setiap run mengambil ulang daftar Top 100 terbaru, sehingga
bila urutan hasil di Meshy bergeser, nama file bisa berubah dan perlu pembersihan duplikat.

```powershell
cd project\showcase\tools\meshy-auto
node download-town.mjs --limit 100 --concurrency 3
```

Opsi lain: `--format glb|fbx|obj|usdz|stl|blend|3mf|dxf`, `--search town`, `--limit N`,
`--list-only` (manifest saja), `--out <folder>`.

### Opsi hemat storage: hanya preview (thumbnail) + galeri HTML

```powershell
cd project\showcase\tools\meshy-auto
node download-town-previews.mjs              # lanjutkan penelusuran + unduh thumbnail + galeri
node download-town-previews.mjs --gallery-only   # hanya rebuild index.html dari manifest
```

Galeri statis di `downloads/town-preview/index.html` bisa dijadikan katalog pemilihan.

---

## 7. Lisensi & catatan

- Model berasal dari komunitas Meshy (pencarian publik `town`); lisensi tercatat per item di
  `manifest.json` field `license` (contoh: `cc0`). Sebelum publikasi ulang massal, pastikan
  lisensi tiap model sesuai kebutuhan (cek `license`/`postUrl`).
- `.chrome-profile/` berisi sesi login Meshy — **jangan pernah di-upload ke server**.
- `downloads/` sudah di-gitignore; jangan commit file GLB ke repo.
- Dialog unduh komunitas Meshy tidak menyediakan opsi "Simpan ke Google Drive" langsung, jadi
  alur yang dipakai: unduh lokal → upload manual ke Drive → tarik ke server.

---

## 8. Prompt siap pakai untuk OpenCode di server

Salin-tempel ke OpenCode setelah file `town` sudah di-upload ke server (atau sebutkan lokasi Drive):

```text
Pasang aset model 3D "town" hasil unduhan Meshy berikut di server ini:

- Sumber file: folder `town` dari Google Drive — 98 file .glb + manifest.json (±9,15 GB).
  Jika belum ada di server, unduh/tarik dulu dari Drive ke /srv/meshy-town.
- Tugas:
  1. Pastikan folder berisi 98 file .glb dan manifest.json sejajar; jangan bawa file .chrome-profile.
  2. Sajikan folder itu lewat Nginx (atau web server yang aktif di server ini) di path /town/
     dengan MIME `model/gltf-binary` untuk .glb, autoindex opsional, Cache-Control 1 hari,
     dan header CORS `Access-Control-Allow-Origin: *`.
  3. Verifikasi: jumlah .glb = 98 = jumlah item status "done" di manifest.json (item "error-url"
     #85 & #91 memang tidak bisa diunduh), ukuran tiap file cocok dengan sizeBytes,
     `curl -I http://<domain>/town/001_Crown_City_Square.glb` mengembalikan 200 +
     Content-Type model/gltf-binary, dan manifest.json bisa diakses.
  4. Laporkan URL akhir untuk tiap file (pola /town/<nama-file>) dan ringkasan verifikasi.
- Jangan ubah/commit isi repo; ini hanya deployment aset statis.
```
