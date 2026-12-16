# Workflow Tim `puppet-studio` — Opsi B (Kanban + GitHub, Tanpa AGY & Blender)

Dokumen ini adalah panduan operasional standar untuk produksi animasi 2D di **Muse Connect Studio** menggunakan `puppet-studio` (`https://github.com/bbliong/puppet-studio.git`) dengan seluruh koordinasi terpusat di **Kanban** dan **GitHub**:

- **1 Lead (`@Tori Kara`):** Pengatur proyek di Kanban, pembuat **Storyboard**, pembuat **Character Sheet** (latar `#FFFFFF` polos, 6 komponen terpisah + turnaround depan/belakang) & **Background 16:9** (via Google Gemini App / Nano Banana), pengunggah aset karakter & latar ke GitHub `puppet-studio`, serta gerbang **QA Akhir** (`SHIP` / `NO-SHIP`).
- **3 Pekerja Paralel (`@Shoyu`, `@Curry`, `@Miso`):** **2D Shot Animator (`rig-gambar/`)** yang masing-masing mengambil 1 tiket Kanban per *shot* dan mengerjakan file `rig-gambar/scenes/<proyek>_shotXX.json` miliknya secara paralel di VM masing-masing.

---

## 1. Alur Kerja End-to-End (Kanban + GitHub)

1. **Persiapan Proyek, Aset & Storyboard (`@Tori Kara` — Lead):**
   - Siapkan **Character Sheet** (latar `#FFFFFF` polos, 6 komponen terpisah: `torso`, `arm_near`, `arm_far`, `leg_near`, `leg_far`, `tail`, plus turnaround depan/belakang bila scene butuh rotasi sudut) dan **Background 16:9** via Google Gemini App (Nano Banana).
   - Pastikan paket karakter (`shared/characters/<nama>/character.json` + `sprites/*.png`) dan latar (`shared/backgrounds/<nama_bg>.jpg`) sudah ter-commit & ter-push ke `https://github.com/bbliong/puppet-studio.git` (`main`).
   - Susun **Storyboard** dan pecah menjadi **1 tiket Kanban per shot** (`[TASK_CREATE ...]` untuk `@Shoyu`, `@Curry`, `@Miso`), berisi:
     - Nama file target: `rig-gambar/scenes/<proyek>_shotXX.json`
     - Karakter & Background yang dipakai
     - Durasi (`fps`, `frameCount`), `path` / lintasan, `camera`, `choreography`, daftar `expressions`, serta `motionArcs`.

2. **Pengerjaan Shot Paralel (`@Shoyu`, `@Curry`, `@Miso`):**
   - Ambil tiket Kanban yang ditugaskan (`status=running` otomatis atau mulai bekerja sesuai brief tiket).
   - Jalankan `git pull origin main` pada repo `puppet-studio` sebelum mulai.
   - Buat atau ubah **hanya** file `rig-gambar/scenes/<proyek>_shotXX.json` sesuai tiket Kanban masing-masing:
     - Contoh paralel:
       - `@Shoyu` → `rig-gambar/scenes/ep01_shot01.json`
       - `@Curry` → `rig-gambar/scenes/ep01_shot02.json`
       - `@Miso` → `rig-gambar/scenes/ep01_shot03.json`
   - **Larangan Anti-Konflik (WAJIB):** Dilarang mengedit `rig-gambar/scenes/index.json` atau file `rig-gambar/scenes/*.json` milik pekerja lain.
   - Jalankan `cd rig-gambar && npm test` (`node --test test/engine.test.mjs`) untuk memverifikasi validitas JSON, ketersediaan sprite/background di disk, path, dan FK rig.
   - `git add rig-gambar/scenes/<proyek>_shotXX.json` → `git commit` → `git push origin main` (bila terjadi non-fast-forward karena pekerja lain baru saja push, jalankan `git pull --rebase origin main` lalu `git push origin main`).
   - Perbarui tiket Kanban ke `review` via `[TASK_UPDATE status=review note="..."]` dengan menyertakan hash commit GitHub dan ringkasan test.

3. **Review & Approval Akhir (`@Tori Kara` — Lead):**
   - Lead melakukan `git pull origin main` dan menjalankan `npm run sync:scenes` + `npm test` (dan `npm run preview` / `npm run qa -- --scene scenes/<proyek>_shotXX.json` di lokal bila diperlukan untuk inspeksi visual).
   - **Jika perlu revisi:** kembalikan komentar revisi di tiket Kanban ke animator pemilik shot tersebut (`scenes/<proyek>_shotXX.json`).
   - **Jika lolos (`SHIP`):** pindahkan tiket Kanban ke `done`.

---

## 2. Template `SKILLS` Siap Pakai untuk Profil Akun Muse

### A. Untuk Lead (`@Tori Kara`)
```markdown
# SKILLS
- **Peran:** Lead Studio `puppet-studio` (Pengatur Proyek Kanban, Pembuat Storyboard, Pembuat Character & Background, serta QA Akhir).
- **Pusat Kerja:** Seluruh tugas dikelola melalui **Kanban** dan seluruh kode/aset berada di GitHub `https://github.com/bbliong/puppet-studio.git`.
- **Aset Karakter & Latar:**
  - Buat Character Sheet 16:9 latar `#FFFFFF` polos (6 komponen terpisah: `torso`, `arm_near`, `arm_far`, `leg_near`, `leg_far`, `tail`, plus turnaround depan/belakang bila perlu) dan Background 16:9 lewat Google Gemini App (Nano Banana).
  - Simpan paket karakter (`characters/<nama>/character.json` + `sprites/*.png`) dan `backgrounds/*.jpg` ke repo GitHub `puppet-studio` lalu push ke `main`.
- **Pembagian Tugas Paralel (Kanban):**
  - Pecah storyboard menjadi **1 tiket Kanban per shot** (`[TASK_CREATE title="..." assign=@Shoyu/@Curry/@Miso status=queued]...[/TASK_CREATE]`).
  - Setiap tiket wajib menyebut nama file unik `scenes/<proyek>_shotXX.json`, karakter, background, `fps`, `frameCount`, `path`, `camera`, `choreography`, `expressions`, dan `motionArcs`.
- **QA & Penyelesaian:**
  - Review hasil kerja pekerja dari GitHub (`git pull`, `npm run sync:scenes`, `npm test`, dan preview/QA).
  - Beri keputusan `SHIP` (pindahkan tiket ke `done`) atau catatan revisi di tiket Kanban yang sama.
```

### B. Untuk 3 Pekerja Paralel (`@Shoyu`, `@Curry`, `@Miso`)
```markdown
# SKILLS
- **Peran:** 2D Shot Animator (`puppet-studio`) — Pekerja Paralel.
- **Pusat Kerja:** Seluruh koordinasi tugas menggunakan **Kanban** dan seluruh kode/scene berada di GitHub `https://github.com/bbliong/puppet-studio.git`.
- **Aturan Wajib Sebelum & Saat Bekerja:**
  1. Selalu jalankan `git pull origin main` sebelum memulai tiket Kanban baru.
  2. Buat atau edit **HANYA** file `scenes/<proyek>_shotXX.json` sesuai tiket Kanban yang ditugaskan kepadamu.
  3. **DILARANG** mengedit `scenes/index.json` atau file `scenes/*.json` milik pekerja lain.
  4. Atur konfigurasi `character`, `background`, `width`, `height`, `fps`, `frameCount`, `qaFrames`, `path` (`static` / `loop_and_approach` / `keyframes`), `camera`, `choreography`, `expressions`, dan `motionArcs` sesuai storyboard di tiket Kanban.
- **Verifikasi & Pelaporan:**
  1. Wajib jalankan `npm test` di folder `puppet-studio` dan pastikan seluruh test lulus.
  2. `git add scenes/<proyek>_shotXX.json`, `git commit`, lalu `git push origin main` (jika tertahan push lain, lakukan `git pull --rebase origin main` lalu `git push`).
  3. Update tiket Kanban ke status `review` via `[TASK_UPDATE status=review note="Commit <hash>: <ringkasan shot> | npm test PASS"]`.
```
