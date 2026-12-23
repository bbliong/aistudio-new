# AGENTS.md — Puppet Studio 2D Universal AI Engineering & Animation Rules

This file is the **single source of truth** for every AI coding agent (Gemini, Claude, Codex, Cursor, Windsurf, Copilot, and Muse Connect Studio agents) working in this repository.

Read this file **before** creating or modifying any scene, character, accessory, or engine module.

## Estafet produksi animasi · mulai di sini

Ketika pengguna meminta **“lanjut”, “lanjutkan”, “continue”, “resume” atau “lanjut dari checkpoint”** untuk produksi ini, baca checkpoint di bawah, [urutan kerja](docs/animation-production/RELAY.md) dan aturan yang relevan di file ini. Teruskan langkah pertama yang belum terbukti selesai. Jangan meminta riwayat chat, mengulang seluruh rencana, atau menunggu agen tertentu. Permintaan spesifik lain tetap mengikuti maksud pengguna.

**Satu agen aktif pada satu waktu di folder proyek yang sama.** Codex, Antigravity (AGY) dan agen pengganti dapat mengerjakan semua tahap. Jangan membagi sesi secara paralel. Blok di bawah adalah satu-satunya status aktif produksi ini. Berkas `.agent-handoff/` berisi riwayat pekerjaan lama.

<!-- ANIMATION-CHECKPOINT:START -->
### Checkpoint aktif · Imajinasi Naoki

- **Revisi dan status** — 062 · `READY` · 23-12-2026 22:43:00 WIB · Antigravity (AGY).
- **Acuan** — `feature/shorts-pipeline`, base `b7fb643` + revisi Episode v2.1 lokal (P0.1–P0.4, P1.1–P1.2 & render ulang HD Tesla T4 selesai; menunggu tinjauan kreatif pengguna atas MP4 baru).
- **Sudah selesai** —
  - **Tahap 1–7 & `naoki/r005` (050–058):** 12/12 karakter `accepted_asset` dengan `exceptions: []` (termasuk perbaikan ketiak hoodie `naoki/r005`), 12/12 rig produksi `HEALTHY`, 28 klip Naoki terkurasi visual (24 approved), motion library 962 klip, Pilot C4 18 dtk lulus 5/5.
  - **Tahap 8 v2.1 — Perbaikan Sistemik P0.1–P0.4 & P1.1–P1.2 + Render Ulang HD Penuh (`87,7 dtk` · `2.631 frame` · `1280×720 30fps` + Audio):**
    - **P0.1–P0.2 (Ekspresi Wajah Bluey-Style):**
      - Ditemukan & diperbaiki bug akar kritis di `naoki_episode_v2_eval.js`: pemanggilan `applyPersonalityOverlay` sebelumnya tertukar urutannya sehingga **menghapus seluruh `controls` menjadi `{}` pada setiap frame**! Selain itu `pers.timing.reactionDelaySec` kini terbaca benar.
      - Dibuat modul DOM-free baru `project/movie-generator/engine/expression_presets.js` yang memisahkan preset asli `NAOKI_PRESETS` (41 kontrol native `naoki/r005`, tanpa `mouth.teeth` yang menonjol) dan `HALO_PRESETS` (53 kontrol umum + `BlushPop`/`CheekRaise` kondisional untuk 6 kucing yang memilikinya).
      - Seluruh 30 shot / 112+ track aktor kini memiliki **5–8 beat ekspresi dinamis** per shot, gerak telinga/ekor multi-beat, anggukan/ayunan kepala-badan (`buildAliveRotations`), serta dorongan `face.Jaw.Mid`/alis saat dialog dengan prioritas penutupan bilabial `M/B/P`.
      - Unit test tegas di `naoki-episode-v2.test.mjs` menjamin **0 silent drop** (`droppedControlKeys: 0`) dan ekspresi multi-beat aktif pada seluruh 30 shot.
    - **P0.3–P0.4 (Kaki Menapak, Siklus Langkah Kontinu & Anti-Melayang/Meluncur):**
      - Dibuat skrip audit tulang kaki `project/movie-generator/tools/audit-clip-locomotion.mjs` untuk 154 klip Halo & 24 klip Naoki.
      - Diperbaiki **bug klip berhenti/beku setelah 1 siklus** (`bindClip` clamp): kini `naoki_episode_v2_eval.js` & `naoki_episode_v2.js` mendukung `clipSegments` (crossfade mulus) serta loop-wrapping kontinu terhadap durasi klip asli (`AN_Popo_run`, `AN_Mixamo_FastRun`, `AN_Mixamo_Walk`, `MESHY_Walking`, `AN_Popo_run_chase`).
      - Diperbaiki **grounding lantai dua arah** di `naoki_episode_v2.js` memakai kalibrasi `restSoleY` per-karakter (`maxFootHoverMeters: 0.0006 m`, `maxFootSinkMeters: 0.0014 m`), mengganti `S27` (jalan `MESHY_Walking` → berhenti → jongkok), `S13` (jalan maju menghadap kamera), `S05` (catwalk Belang), `S18–S19` & `S22` (lari cepat 1,8 dtk lalu berhenti), serta `S24` (Ireng pakai `AN_Popo_25_glance` bebas T-pose).
    - **P1.1–P1.2 (Staging, Set Ruang Tamu Bluey & Bayangan Per-Kaki):**
      - Jarak antar-aktor `S01`/`S10`/`S28`/`S30` dirapikan (`minSeparationByCut`: `S01 = 0,744 m`, `S30 = 0,644 m`, nol tumpuk, seluruh 12 karakter masuk frame utuh).
      - Ruang tamu `buildLivingRoom()` diperkaya meniru `project/showcase/backgrounds/living_room.jpg` (tekstur lantai kayu hangat, wallpaper garis krem + lis putih, karpet karang bermotif + rumbai, sofa koral berbantal, lukisan dinding, jendela tirai persik + sinar matahari, tanaman monstera pot, rak buku + boks mainan, bantal lantai pastel) + **bayangan kontak lunak FK per-kaki** (`shadowFootL/R` + `shadowBody`).
    - **Render Ulang HD Colab Tesla T4 & Gerbang Verifikasi:**
      - `production/reviews/episode-v2/naoki-imajinasi-v2.mp4` (`25,92 MiB`, `27.182.289` byte, H.264 1280×720 30fps + AAC 44,1 kHz stereo, `87,70 dtk`), dirender pada NVIDIA Tesla T4 (`14,2 fps`, `184,9 dtk`); sesi Colab sudah dihentikan (`No active sessions`).
      - 4 lembar QA terverifikasi mata + sampel langsung dari MP4: `episode-qa-sheet.png`, `s22-silent-acting.png`, `expressions-closeup-sheet.png`, `locomotion-stride-sheet.png`, dan `metrics.json` (**`allPass: true`**).
- **Verifikasi** —
  - `node --test project/movie-generator/test/naoki-episode-v2.test.mjs project/movie-generator/test/naoki-crown-pilot.test.mjs` → **6/6 PASS**.
  - `project/showcase`: 29/29 production tests PASS + `npm run lint` (`tsc --noEmit`) PASS.
  - `production/reviews/episode-v2/metrics.json`: `castLoaded: 12`, `droppedControlKeys: 0`, `activeExpressionFrames: 448/448`, `maxFootHoverMeters: 0.0006`, `maxFootSinkMeters: 0.0014`, `nonLocomotionSlides: 0`, `frozenLocomotionFrames: 0`, `footSlidePass: true`, `minSeparationByCut: {S01: 0.744, S30: 0.644}`, `boundaryJumps: [0, 0.0051]`, `seekDeterministic: true`, **`allPass: true`**.
  - `colab status`: `No active sessions`.
- **Posisi & langkah berikut** —
  - Episode v2.1 siap ditinjau ulang secara visual oleh pengguna pada `production/reviews/episode-v2/naoki-imajinasi-v2.mp4`.
  - Jika pengguna menyetujui hasil visual: tandai Tahap 8 `DONE` (atau lanjutkan opsional **P1.3**: ganti dialog formant ke TTS Indonesia alami per karakter jika diinginkan, lalu commit atas persetujuan pengguna).
- **Berkas sesi terakhir** — `project/movie-generator/engine/expression_presets.js`, `project/movie-generator/tools/audit-clip-locomotion.mjs`, `project/movie-generator/tools/build-episode-v2-scene.mjs`, `project/movie-generator/scenes/three/naoki-imajinasi-v2.json`, `project/movie-generator/engine/naoki_episode_v2_eval.js`, `project/movie-generator/engine/naoki_episode_v2.js`, `project/movie-generator/tools/render-episode-v2.mjs`, `project/movie-generator/tools/colab-render-episode-v2.mjs`, `project/movie-generator/test/naoki-episode-v2.test.mjs`, `docs/animation-production/STAGE8_TODO_NOTES.md`, `AGENTS.md`, `production/reviews/episode-v2/{naoki-imajinasi-v2.mp4,episode-qa-sheet.png,s22-silent-acting.png,expressions-closeup-sheet.png,locomotion-stride-sheet.png,metrics.json}`.
<!-- ANIMATION-CHECKPOINT:END -->

**Cara menyimpan.** Ubah hanya isi di antara penanda checkpoint untuk mencatat progres. Naikkan nomor revisi, waktu, agen, status, tiket, hasil yang terverifikasi, file/bukti, tes, kendala, proses tersisa dan satu tindakan berikut yang konkret. Simpan `IN_PROGRESS` beserta sasaran sebelum mengedit atau menjalankan pekerjaan panjang. Perbarui setiap sublangkah yang bisa diuji, sebelum berpindah tiket, setelah kegagalan dan sebelum berhenti. Jangan menunggu peringatan kuota. Gunakan `READY` untuk estafet, `BLOCKED` jika benar-benar tertahan dan `DONE` hanya setelah seluruh lingkup lulus. Baca kembali blok tersimpan sebelum menutup sesi. Jangan menyimpan rahasia atau menimpa perubahan pengguna.

---

## 0. Active projects and archived workflows

- **[Animation production v1](docs/animation-production/README.md)** — For new production work use Naoki `naoki-senyum-ke-jahil-3d.glb` and the 11 Halo `<id>_showcase.glb` cats. Follow the [sequential handoff](docs/animation-production/RELAY.md). The 21 Meshy cat GLBs are paused in [not_used/meshy-cats/](not_used/meshy-cats/README.md). Preserve historical local demo URLs and the separate Naoki motion libraries.

- **`blender/`** — **Workflow Blender (3D-to-2D):** 1 `.blend` master terbaru per karakter (`blender/characters/<id>/<Nama>.blend` untuk 11 kucing Halo + Naoki), adegan & demo (`blender/scenes/`), 7 paket sumber properti/partner (`blender/packs/`), Python Blender generators (`blender/tools/`), Blender docs (`blender/docs/`), and Python unit tests (`blender/test/`).
- **`project/showcase/`** is the npm root. `showcase-karakter.html` loads the character catalog in `engine/showcase_catalog.js`. Keep runtime exports in `characters/`, `animations/` and `backgrounds/`. Use `npm run dev` for Express/Vite or `npm run preview:studio` for the static server on port 4175.
- **`project/movie-generator/`** contains the film players, `scenes/three/*.json`, `engine/`, `tools/` and `test/`. Keep timing, camera, action and sound synchronized. Preview Poncat at `/project/movie-generator/ido-rooftops.html?castle&poncat` on the static server. Run movie tools from the repository root.
- **`blender/library/`** holds source libraries. Preserve exported URLs using `project/showcase/tools/asset-paths.mjs` across tests, local servers and production builds. The 76-clip GLB lives in `blender/library/motion-library/showcase-sources/`.
- **`archive/`** contains the earlier Canvas studio (`rig-gambar-legacy/`), sprite packs (`shared-legacy/`) and compatibility assets (`poc_bingo/`). Keep new production work in the active projects.
- **`references/`** — **Reference Materials (separate from Halo/Popo production):** `references/bluey-reference/`, `references/characters/{bingo,bluey}/`, `references/backgrounds/yoga_*.jpg`, `references/motion-sets/`, and `references/storyboards/`.

---

## 1. Canvas animation quality rules (mandatory for legacy Canvas maintenance)

Sections 1–3 describe `archive/rig-gambar-legacy/`. Relative `engine/` paths in these sections refer to that directory. Apply the visual principles to current productions while using their own rigs and scene formats.

1. **Always Use Real Illustrated Character Packs (`archive/shared-legacy/characters/*/character.json` or `character-full.json`)**
   - **NEVER** draw procedural vector characters (stick figures, primitive oval heads/limbs) when rigged sprite packs exist under `archive/shared-legacy/characters/`.
   - Every character must animate through `archive/rig-gambar-legacy/engine/rig.js` + `archive/rig-gambar-legacy/engine/skinning.js` with `rendering.meshSkinning: true` so limbs, tails, and torsos deform organically without rigid seams.
   - Five-sprite character packs (e.g., `bambang`, `popo`) omit `arm_far.png`; `archive/rig-gambar-legacy/engine/actor_drawer.js` automatically falls back to `arm_near_open.png`.

2. **Scenes Must Be Declarative JSON (`archive/rig-gambar-legacy/scenes/*.json`)**
   - Put choreography, timing, camera, lighting, occlusion masks, and cast placement in `archive/rig-gambar-legacy/scenes/<name>.json` — **NEVER** hardcode shot choreography or frame numbers inside `archive/rig-gambar-legacy/engine/renderer.js`.
   - Use default single-rig mode for simple 1-character shots (`shot01`–`shot03`). Use `"mode": "multi_rig"` for scenes that need manual actor tracks across cuts, doorway depth layers, or an ensemble cast. A multi-cut scene can have a single actor, as in `popo_tidur_petir`.
   - Use `"interpolation": "smooth"` on keyframe paths to keep momentum through waypoints without overshooting during pauses.

3. **Character-to-Background Visual Integration Rules (No "Pasted-On" Look)**
   - **Bluey illustration reference for every set**: Before creating or revising a background, layout, foreground layer, prop, or accessory, open the relevant illustration in `project/showcase/backgrounds/`. Use `project/showcase/backgrounds/living_room.jpg` as an interior reference and `project/showcase/backgrounds/shot07_garden_lunch.png` for outdoor picnic staging. Match the Bluey-style palette, shape language, line weight, perspective, and simple cel shadows throughout the shot. Carry the same treatment from large furniture down to food and handheld objects. Check a rendered wide frame for layout and a close-up for prop detail against the reference.
   - **Cel-Multiply Contact Shadows**: Always enable `compositing.celMultiplyShadow: true`. Warm mahogany/terracotta `multiply` shadows allow rug/floor patterns to show richly through the shadow, paired with FK-tracked per-foot contact shadows that soften when paws lift mid-stride.
   - **Per-Actor `source-atop` Environmental Lighting**: Always set `compositing.topLightAlpha` (overhead ceiling/sky light rim) and `compositing.floorBounceAlpha` (warm floor/rug bounce light onto paws and lower legs).
   - **Depth Atmosphere**: Mid-depth actors (`"depth": "mid"`) must receive subtle atmospheric lift (`compositing.midHazeAlpha` and `compositing.midBlurPx`) so they visually recede behind foreground occlusion planes.
   - **Pastel Film Harmony**: Against soft illustrated/pastel backgrounds, never over-boost contrast/saturation. Prefer `contrast: 0.94–0.96`, `saturation: 0.95–0.98`, `brightness: 1.01–1.03`, `sepia: 0.03–0.05`, `edgeSoftnessPx: 0.25–0.35`, plus subtle `compositing.sceneGlowAlpha: 0.06–0.08`.
   - **True Architectural Scale**:
     - Foreground actors should fill **~55–68% of vertical frame height** with feet planted firmly on the floor/rug plane.
     - Mid-depth actors emerging from doorways should fill **~70–85% of the doorway opening height**.
   - **Sprite Calibration Without Breaking Shared Packs**: If a specific character sprite PNG has transparent bottom padding or short leg overlap (e.g., `characters/bobol`), apply per-actor `"proportionOverrides"` in the scene JSON (`torso_offset_z`, `ppu_leg`, `sh_near_z_offset`, etc.) instead of altering shared `character.json` files used by other scenes.

4. **Depth Layering & Occlusion Masks**
   - When characters emerge from doorways or pass behind furniture, assign `"depth": "mid"` and define `"occlusionMasks"` (or `"doorwayMasks"`) as pixel-space polygons (`[[x, y], ...]`) matching the foreground trim of the background image.
   - `engine/compositing.js` clips and replays the exact background pixels over `"mid"` actors before drawing `"front"` actors.

5. **Pluggable Accessories Rule**
   - Never add `if (accessory === "...")` branches to `engine/renderer.js` or `engine/actor_drawer.js`.
   - Create a standalone module under `engine/accessories/<id>.js` exporting `{ id, mode, render(ctx, payload), renderBehind?(ctx, payload) }` and register it in `engine/accessories/index.js`:
     - `mode: "overlay"` — drawn on top of the rigged character (e.g., `granny_glasses`, `writing_pen`, `polka_umbrella`), with an optional `renderBehind` hook for wrap-around props/shelters (e.g., `cardboard_box`).
     - `mode: "replace"` — replaces the standing body with a prop-enclosed/transformed rig (e.g., `laundry_basket` with the real character's face clipped inside slanted holes and waddling with the rig's stride).
   - **Multi-Cut & Weather Support**: `multi_rig` scenes can optionally define `"cuts": [{ id, label, start, end, background, occlusionMasks, compositing, weather }]` so one storyboard shot seamlessly cuts across locations and weather (e.g., `"weather": { "type": "rain", "intensity": 1.0, "puddleRipples": [[x, y], ...] }`).

6. **Organic Turnaround Rule (Full Volume — Never Cardboard Flip or Squish)**
   - Place turnaround keyframes (`right` ↔ `left`) on **planted pivot beats** (arrive in original facing → brief 0.18–0.24s pivot interval to new facing → accelerate out) so characters never moonwalk backwards mid-sprint.
   - `engine/turnaround.js` MUST preserve full chunky Bluey volume (`|fx| >= 0.96`, never horizontally squished/"gepeng"), bridge `right ↔ left` through `front`/`back` on multi-angle packs, preserve facing sign `fx` on camera glances (`left → front → left`), trigger 2-frame turn-blinks when blink sprites exist, and drive continuous 2.5D cylindrical `yaw` (`-1..+1`).
   - For true Bluey-style non-flip head turns, character packs can optionally provide separated facial & ear layers (`torso_body`, `ear_far`, `ear_near`, `eyes`, `eyes_blink`, `mouth_smile`/`snout`); `engine/actor_drawer.js` automatically slides those layers across the cylindrical head via `yaw` without flipping the body.

---

## 2. Modular Engine Architecture Map

Keep every JS file **small, single-responsibility, and acyclic**. Pure math/evaluation modules MUST remain **100% DOM-free** so Node's built-in test runner executes them directly without a browser.

| Module | Pure / DOM-free? | Responsibility |
| --- | --- | --- |
| `engine/math.js` | Yes | C2 easing (`smootherstep`, `plateauC2`), `sampleSmoothTrack`, 2D bone matrices (`makeBoneLocalMat`, `matMul`, `matTransform`). |
| `engine/turnaround.js` | Yes | Organic turnaround kinematics: auto `front`/`back` bridge synthesis, symmetric facing preservation, head-lead/hip-lag torso twist, turn-blink, pivot foot lift, arm tuck, tail follow-through. |
| `engine/path.js` | Yes | World projectors (`createWorldProjectors`) & path evaluators (`static`, `loop_and_approach`, `keyframes`). |
| `engine/rig.js` | Yes | Forward kinematics (`evaluateRig`), expression & motion-arc schedules (`getExpressionAtTime`, `showMotionArcsAtTime`). |
| `engine/toycar.js` | Yes | Specialized IK hand/foot contact solver for `toycar_natural`. |
| `engine/props.js` | Partial (`createPropEvaluator` is pure) | Declarative scene prop tracks, bone attachment, and prop drawing. |
| `engine/camera.js` | Yes | Pure camera evaluator (`static`, `push_in` logarithmic zoom, head tracking, bokeh). |
| `engine/multi_rig.js` | Yes | Multi-character cast evaluator (`createMultiRigEvaluators`), `proportionOverrides` merging, HUD inspection (`inspectMultiRigFrame`). |
| `engine/skinning.js` | Canvas 2D | Textured mesh & strip skinning for torso, arms, legs, and tail. |
| `engine/assets.js` | Browser Fetch/Image | Async image & JSON loader for single-rig and `multi_rig` scenes. |
| `engine/compositing.js` | Partial (`buildActorFilterString` is pure) | Cel-multiply & FK foot shadows, `source-atop` lighting, occlusion masks, sun beams, scene atmosphere. |
| `engine/accessories/index.js` | Yes (registry) | Pluggable registry (`registerAccessory`, `getAccessory`, `getAccessoryMode`, `listAccessories`). |
| `engine/accessories/*.js` | Canvas 2D | Standalone bone-tracked accessory modules (`granny_glasses.js`, `laundry_basket.js`, etc.). |
| `engine/actor_drawer.js` | Canvas 2D | Unified rigged character body & held-prop drawer shared by single-rig and multi-rig modes. |
| `engine/renderer.js` | Canvas 2D | Thin `PuppetStageRenderer` orchestrator + `buildContactSheet()`. |
| `engine/studio_player.js` | Browser DOM | Interactive UI player controller (manifest loader, FPS-paced loop, scrubber, keyboard shortcuts, Contact Sheet modal). |
| `engine/hallway_cast.js` | Shim | Backwards-compatible re-exports only. Do not add new logic here. |

---

## 3. How to Add a New Scene or Accessory

### A. Adding a New `multi_rig` Scene (`archive/rig-gambar-legacy/scenes/<project>_shotXX.json`)
```json
{
  "id": "ep02_shot01_example",
  "title": "Shot Example — Multi-Rig Cast",
  "mode": "multi_rig",
  "character": "references/characters/bluey/character.json",
  "background": "project/showcase/backgrounds/living_room.jpg",
  "width": 1920,
  "height": 1080,
  "fps": 30,
  "frameCount": 300,
  "qaFrames": [1, 45, 90, 135, 180, 225, 270, 300],
  "rendering": {
    "meshSkinning": true,
    "supersample": 2,
    "contrast": 0.95,
    "saturation": 0.96,
    "brightness": 1.02,
    "sepia": 0.04,
    "edgeSoftnessPx": 0.30
  },
  "compositing": {
    "celMultiplyShadow": true,
    "bodyShadowAlpha": 0.35,
    "footShadowAlpha": 0.28,
    "topLightAlpha": 0.13,
    "floorBounceAlpha": 0.17,
    "midHazeAlpha": 0.11,
    "midBlurPx": 0.45,
    "sceneGlowAlpha": 0.075
  },
  "occlusionMasks": [],
  "actors": [
    {
      "id": "bluey_lead",
      "label": "Bluey",
      "character": "references/characters/bluey/character.json",
      "depth": "front",
      "accessory": null,
      "start": 0.0,
      "end": 10.0,
      "path": {
        "mode": "keyframes",
        "interpolation": "smooth",
        "keyframes": [
          { "t": 0.0, "x": 420, "y": 960, "scale": 1.25, "view": "right" },
          { "t": 5.0, "x": 1480, "y": 960, "scale": 1.25, "view": "right" }
        ]
      },
      "choreography": {
        "preset": "custom",
        "strideWorld": 1.15,
        "runs": [[0.0, 0.2, 4.8, 5.0]]
      },
      "expressions": [[1, "torso_smile"]]
    }
  ]
}
```

### B. Adding a New Pluggable Accessory
1. Create `archive/rig-gambar-legacy/engine/accessories/<my_prop>.js`:
   ```js
   export const myPropAccessory = {
     id: "my_prop",
     mode: "overlay", // or "replace"
     render(ctx, { torsoImg, images, pathState, R, projectors }) {
       // Draw in actor-local world coordinates using projectors.wx, projectors.wz, projectors.PPU
     },
   };
   ```
2. Import and call `registerAccessory(myPropAccessory)` inside `archive/rig-gambar-legacy/engine/accessories/index.js`.
3. Reference `"accessory": "my_prop"` inside any actor in `archive/rig-gambar-legacy/scenes/*.json`.
4. Add a unit test asserting `hasAccessory("my_prop")` in `archive/rig-gambar-legacy/test/engine.test.mjs`.

---

## 4. Storyboard & Scene Authoring Rules (MANDATORY)

Use the scene format of the target player. The `multi_rig` schema, sprite paths and Editor Rig instructions below apply to archived Canvas scenes.

### Dialogue-driven scenes

Whenever the user provides a dialogue **transcript** (with or without an existing storyboard brief) and asks an AI agent to generate or update a storyline and `scenes/<project>_shotXX.json`, follow this exact pipeline so the animation, timing, acting, and camera match the storyboard:

1. **Parse the Transcript Into Numbered Dialogue Beats**:
   - Break the transcript into ordered beats with `speaker`, `actorId`, Indonesian `text`, emotional subtext, and explicit `start` / `end` timecodes (estimate ~11–14 Indonesian characters/second, plus `0.35–0.65s` reaction/breath pauses between turns).
   - Keep every `transcript[]` item (`id`, `cutId`, `actorId`, `speaker`, `voiceName`, `voiceStyle`, `start`, `end`, `text`) strictly synchronized with `cuts[].id` and `actors[].id` so `engine/acting.js` (`evaluateFacePerformance`) opens mouths cleanly during active speech and closes them during pauses.

2. **Build a Storyboard Beat Sheet Before Writing Scene JSON**:
   - Map every transcript beat into a clear storyboard table before authoring keyframes:
     `| Cut ID | Timecode (s) | Location / Background | Camera Framing (zoom + focus) | Cast & Depth (mid/front) | Blocking / Path Keyframes | Choreography & Triggers | Micro-Expression (brows + gaze) | Props / Weather |`
   - Maintain visual story continuity across cuts:
     - Respect 180-degree screen direction (`view: "left"` ↔ `"right"`) across cut boundaries.
     - Place `left` ↔ `right` turnarounds on planted pivot beats (`0.18–0.24s`), never mid-sprint.
     - Define `occlusionMasks` matching foreground doorways, desks, or furniture wherever actors use `"depth": "mid"`.
     - Ensure every cut physically advances the narrative beat (establishing entrance → dialogue/reaction → physical payoff/prop beat → closing beat).

3. **Select Modular Full-Rig Character Packs & Respect Official Gender/Size Canon**:
   - Always assign `"character": "characters/<name>/character-full.json"` for the **9 ready modular full-rig characters**, and NEVER invert canonical sizes or genders:
     - **Scale rule**: `large` (`~1.15–1.20`), `medium` (`~0.95–1.00`), `small` (`~0.68–0.74`) at standard foreground distance.
     - **Visual gender rule (Opsi A)**: Female packs set `profile.eyelashes: true` & `profile.blush: true` (rendered automatically by `engine/modular_actor.js`); male packs keep `eyelashes: false`.
     - **Official Character Canon**:
       - `bambang` (`character-full.json`): Male · Large (`1.18`) · Layered face · Voice `Charon`
       - `belang` (`character-full.json`): Female · Medium (`0.98`) · Layered face · Bulu mata & blush · Voice `Kore`
       - `bobol` / Oren (`character-full.json`): Female · Small (`0.72`) · Layered face · Bulu mata & blush · Voice `Puck`
       - `cupi` (`character-full.json`): Female · Medium (`0.96`) · `dynamicComposite` (heterochromia) · Bulu mata & blush · Voice `Kore`
       - `ido` (`character-full.json`): Female · Small (`0.70`) · `dynamicComposite` · Bulu mata & blush · Voice `Puck`
       - `ireng` (`character-full.json`): Male · Medium (`1.00`) · `dynamicComposite` · Voice `Charon`
       - `poncat` (`character-full.json`): Male · Medium (`1.00`) · `dynamicComposite` · Voice `Fenrir`
       - `pontu` (`character-full.json`): Female · Medium (`0.96`) · `dynamicComposite` · Bulu mata & blush · Voice `Zephyr`
       - `popo` / Pupu (`character-full.json`): Female · Small (`0.70`) · `dynamicComposite` · Bulu mata & blush · Voice `Puck`
       - *(Upcoming full-rig canon)* `pobi` & `pobo`: Twin Male · Small (`0.70`)
   - Reserve legacy `character.json` only for packs without a `character-full.json` (e.g., `bluey`). Never invent uncalibrated paths or procedural vector characters.

4. **Direct Bluey-Style Micro-Expressions & Staggered Body Acting**:
   - Enable `"acting": { "enabled": true, "eyeLeadSec": 0.10, ... }` on every speaking/reacting actor.
   - Drive `acting.gaze` toward `{ "target": "actor:<otherId>" }` during conversation/listening and `{ "point": [x, y] }` or `{ "dir": [dx, dy] }` for props/offscreen beats.
   - Choose `acting.brows` moods strictly from `BROW_MOOD_PRESETS` (`neutral`, `happy`, `shy`, `smug`, `cheeky`, `focused`, `excited`, `curious`, `surprised`, `warm`, `relaxed`, `skeptical`, `worried`, `sad`, `angry`, `laugh`):
     - **Important**: Use `worried` (with `torso_worried`) for concern, confusion, or hesitation — it preserves upright ears, live gaze eyes, and zero teardrops. Use `sad` / `torso_sad` / `torso_crying` **ONLY** when the storyboard explicitly calls for crying or tears.
     - Use `shy`, `smug`, `cheeky`, and `happy` for Bluey/Bingo-style curved lower-lid cheek squints and asymmetric eyebrows on playful, bashful, or warm beats.
   - Layer staggered `acting.triggers` (`alert_look`, `lean_in`, `point_gesture`, `nod_ack`, `write_stroke`, `turn_greet`, `offer_present`, `hop_settle`, `warm_laugh`, `desk_hunch`, `chest_tuck`, `open_explain`, `weight_shift`, `sofa_vault`, `sofa_climb`, `tumble_flop`) on dialogue accents, thought beats, and listener reactions, respecting held props (`writes`, `carries`, `cradles`, `deskHoldTurn`). Standing dialogue/thought beats should use planted-foot weight shifts (`hip_x` counter-lean) and posture contrast (`desk_hunch` -> `chest_tuck` / `open_explain`) rather than rigid static torsos. For acrobatic furniture entries (`sofa_vault`, `sofa_climb`, `tumble_flop`), pair with `choreography.lounges` 6-tuple `[a, b, c, d, leanDeg, hipTiltDeg]` (e.g. `-38` deep sofa recline, `-80` flat chaise lie-down) so root `hip_deg` rotates cleanly without breaking foot grounding elsewhere.

5. **Storyboard-Matched `qaFrames` & Verification**:
   - Set `qaFrames` to cover at least one representative frame per cut plus peak emotion, turnaround, prop-contact, and dialogue moments, then inspect via Contact Sheet.

### Scenes driven by physical acting and sound

1. Map the initial state, cue, visible reaction, and final pose in the storyboard. Give every camera cut a purpose. Use the established character pack and background palette, and identify which parts of the character support its weight.
2. Keep cuts, actor keyframes, lighting cues, and soundtrack timing on the same scene clock. Check the actor on both sides of each cut. When changing illustrated pose artwork, align contact points across the change and check that the moving parts can be edited in the rig.
3. Test the scene in the interactive player with sound, inspect the key frames in a contact sheet, and verify the audio track in the delivered video when the scene includes sound. For manual single-actor scenes, verify the timeline opens via **Impor proyek** in Editor Rig.

Use the [Movie Creation guide for Puppet Studio](.agents/skills/movie-creation/references/puppet-studio.md#contoh-produksi-popo-terbangun-karena-petir) and the [Popo storyboard](references/storyboards/popo_tidur_petir.md) for a complete example.

---

## 5. Legacy Kanban coordination

Only for separate, explicitly assigned legacy Kanban work (see `WORKFLOW_TEAM.md`). The current animation production follows the sequential checkpoint above.
- **Shot Animators** edit only assigned scenes under `project/movie-generator/scenes/three/` or the assigned Blender scene.
- Coordinate shared catalog, engine and manifest changes with the Studio Lead. Preserve other workers’ edits.
- Preserve Shots 01–04 when maintaining `archive/rig-gambar-legacy/engine/`.

---

## 6. Mandatory Verification Checklist Before Finishing Any Task

Every AI agent MUST run and pass all checks after the final edit:
1. **Blender** — from `blender/`, run `python -B -m unittest discover -s test -p "test_*.py"` with Python 3, NumPy, Node.js and `ffprobe` on PATH.
2. **Web projects** — from `project/showcase/`, run `npm run test:all`, `npm run lint` and `npm run build`. `npm test` runs showcase tests and `npm run test:movie` runs the sibling movie-generator tests. Add coverage for new functions, scenes and accessories.
3. **Visual QA** — for visual changes, inspect rendered `qaFrames` across key storyboard beats. For Poncat Castle, run `node project/movie-generator/tools/ido-parkour.mjs castle poncat` from the repository root with Playwright and Chrome available. Check for the following issues.
   - Grounded contact shadows (no floating feet)
   - Seamless hip/limb joins (no gaps on non-Bluey packs)
   - Accurate doorway/furniture occlusion masks
   - Cohesive color temperature and architectural scale between characters and background.
