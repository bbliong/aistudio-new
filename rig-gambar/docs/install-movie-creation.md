# Pasang dan pakai Movie Creation di Codex

**Movie Creation** adalah skill untuk storyboard, sinematografi, akting karakter, warna dan depth, editing, serta QA render Puppet Studio. Paket lengkapnya ada di [`.agents/skills/movie-creation/`](../../.agents/skills/movie-creation/SKILL.md) dalam repo ini.

## Pakai di Puppet Studio

1. Buka folder checkout Puppet Studio sebagai workspace di Codex. Gunakan checkout yang sudah memuat folder `.agents/skills/movie-creation/`.
2. Ketik `$` lalu pilih **Movie Creation**, atau gunakan `/skills` di Codex CLI untuk melihat daftar skill.
3. Kirim permintaan dengan menyebut skill. Contoh:

   ```text
   Pakai $movie-creation untuk membuat storyboard adegan Popo tidur di sofa.
   Rancang shot lebar dan shot dekat, atur gerak napas serta telinga,
   lalu cek kontak karakter dengan sofa pada hasil render.
   ```

Codex mencari skill repo dari folder kerja hingga root repo. Jika daftar skill belum memuat **Movie Creation**, buka ulang Codex dengan Puppet Studio sebagai workspace. [Dokumentasi skill Codex](https://learn.chatgpt.com/docs/build-skills#where-codex-loads-local-skills)

## Pasang untuk semua project

Jalankan salah satu blok ini dari root checkout Puppet Studio. Instalasi pribadi menyalin seluruh paket, termasuk `references/` dan metadata `agents/`.

### Bash · Linux, macOS, atau WSL

```bash
movie_skill_target="$HOME/.agents/skills/movie-creation"
mkdir -p "$HOME/.agents/skills"
if [ ! -e "$movie_skill_target" ] && [ ! -L "$movie_skill_target" ]; then
  cp -R .agents/skills/movie-creation "$movie_skill_target"
fi
```

### PowerShell · Windows

```powershell
$movieSkillRoot = Join-Path $HOME ".agents\skills"
$movieSkillTarget = Join-Path $movieSkillRoot "movie-creation"
New-Item -ItemType Directory -Path $movieSkillRoot -Force | Out-Null
if (!(Test-Path -LiteralPath $movieSkillTarget)) {
    Copy-Item -LiteralPath ".agents\skills\movie-creation" -Destination $movieSkillTarget -Recurse
}
```

Kedua perintah menjaga salinan pribadi yang sudah ada. Setelah itu, buka Codex di project lain dan panggil `$movie-creation`. Jika dua entri muncul saat bekerja di Puppet Studio, pilih entri dengan path `.agents/skills/movie-creation/SKILL.md` dari repo. [Dokumentasi lokasi dan nama skill](https://learn.chatgpt.com/docs/build-skills#where-codex-loads-local-skills)

## Buka materi skill

- [Instruksi utama Movie Creation](../../.agents/skills/movie-creation/SKILL.md)
- [Storyboard, kamera, dan kontinuitas](../../.agents/skills/movie-creation/references/storyboard-camera.md)
- [Akting dan gerak karakter](../../.agents/skills/movie-creation/references/character-performance.md)
- [Art direction, warna, dan depth](../../.agents/skills/movie-creation/references/art-direction-depth.md)
- [Editing, suara, render, dan QA](../../.agents/skills/movie-creation/references/editing-delivery.md)
- [Alur Puppet Studio dan contoh Popo](../../.agents/skills/movie-creation/references/puppet-studio.md)
