# Kucing Meshy yang dijeda

11 GLB dua kaki dan 10 GLB empat kaki, total 599.701.212 byte. Bambang hanya memiliki versi dua kaki. [Manifest](manifest.json) memuat jalur relatif dari root repositori, ukuran dan SHA-256 sebelum pemindahan. Pertahankan folder ini saat berbagi workspace. Git lokal mengabaikan `archive/`.

- Varian tidak ditawarkan di katalog dan tidak disalin ke build. Server lokal dan alat parkour masih bisa membaca URL lama yang persis terdaftar untuk membuka dua demo Ido dan menjalankan pemeriksaan historis. Arsip ini bukan sumber film baru.
- Master Blender pendamping di `blender/characters/<id>/meshy/`, pustaka gerak dan seluruh varian Naoki tidak dipindah. Saat dinonaktifkan, generator `tools/ido-meshy/build.mjs` menulis eksperimen ke `blender/out/meshy-cats/<id>/`, terpisah dari salinan arsip.
- Untuk mengaktifkan kembali seluruh paket, jalankan dari root dengan PowerShell. Periksa dahulu bahwa tidak ada modifikasi yang sedang dikerjakan pada tujuan. Langkah ini menyalin arsip tanpa menimpa file dan memeriksa hasilnya.

```powershell
$ErrorActionPreference = 'Stop'
$files = Get-Content -Raw -LiteralPath 'not_used/meshy-cats/manifest.json' | ConvertFrom-Json
if ($files.Count -ne 21) { throw 'Manifest tidak lengkap' }
foreach ($file in $files) {
  if ($file.source -notmatch '^project/showcase/characters/([a-z]+)/\1_meshy_[24]\.glb$' -or
      $file.archived -ne ($file.source -replace '^project/showcase/characters/', 'not_used/meshy-cats/')) { throw $file.source }
  if (Test-Path -LiteralPath $file.source) { throw $file.source }
  if ((Get-FileHash -LiteralPath $file.archived).Hash -ne $file.sha256) { throw $file.archived }
}
foreach ($file in $files) {
  [IO.File]::Copy((Resolve-Path -LiteralPath $file.archived).Path, (Join-Path $PWD $file.source), $false)
  if ((Get-FileHash -LiteralPath $file.source).Hash -ne $file.sha256) { throw $file.source }
}
```

Setelah lengkap, ubah `MESHY_CATS_ENABLED` menjadi `true` di [katalog](../../project/showcase/engine/showcase_catalog.js), periksa halaman pembanding sebelum menampilkan tautannya, lalu ulangi pemeriksaan `AGENTS.md`. Pertahankan manifest yang dibaca alat lokal. [Rencana produksi aktif](../../docs/animation-production/README.md).
