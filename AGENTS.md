# AGENTS.md — Puppet Studio 2D Universal AI Engineering & Animation Rules

This file is the **single source of truth** for every AI coding agent (Gemini, Claude, Codex, Cursor, Windsurf, Copilot, and Muse Connect Studio agents) working in this repository.

Read this file **before** creating or modifying any scene, character, accessory, or engine module.

---

## 0. Repository Layout (Two Workflows + Shared + References)

- **`blender/`** — **Workflow Blender (3D-to-2D):** 1 `.blend` master terbaru per karakter (`blender/characters/<id>/<Nama>.blend` untuk 11 kucing Halo + Naoki), adegan & demo (`blender/scenes/`), 7 paket sumber properti/partner (`blender/packs/`), Python Blender generators (`blender/tools/`), Blender docs (`blender/docs/`), and Python unit tests (`blender/test/`).
- **`rig-gambar/`** — **Workflow Rig Manual Gambar 2D (JS Studio + Three.js preview):** HTML5 Canvas 2D puppet engine (`rig-gambar/engine/`), declarative JSON scenes (`rig-gambar/scenes/`), interactive studio & manual rig editor (`rig-gambar/studio/`), Three.js 3D-to-2D preview (`rig-gambar/poc-bingo-3d-2d.html`), Express/Vite server (`rig-gambar/server.ts`, `rig-gambar/vite.config.ts`), Node CLI tools (`rig-gambar/tools/`), and Node tests (`rig-gambar/test/`).
- **`shared/`** — **Shared Assets (no duplication):** 2D character sprite packs, `character.json`/`character-full.json`, and Blender→WebGL `<id>_2d.glb` exports (`shared/characters/`), plus shared production backgrounds & palettes (`shared/backgrounds/`).
- **`references/`** — **Reference Materials (separate from Halo/Popo production):** `references/bluey-reference/`, `references/characters/{bingo,bluey}/`, `references/backgrounds/yoga_*.jpg`, `references/motion-sets/`, and `references/storyboards/`.

---

## 1. Golden Rules for 2D Animation Quality (MANDATORY)

1. **Always Use Real Illustrated Character Packs (`shared/characters/*/character.json` or `character-full.json`)**
   - **NEVER** draw procedural vector characters (stick figures, primitive oval heads/limbs) when rigged sprite packs exist under `shared/characters/`.
   - Every character must animate through `rig-gambar/engine/rig.js` + `rig-gambar/engine/skinning.js` with `rendering.meshSkinning: true` so limbs, tails, and torsos deform organically without rigid seams.
   - Five-sprite character packs (e.g., `bambang`, `popo`) omit `arm_far.png`; `rig-gambar/engine/actor_drawer.js` automatically falls back to `arm_near_open.png`.

2. **Scenes Must Be Declarative JSON (`rig-gambar/scenes/*.json`)**
   - Put choreography, timing, camera, lighting, occlusion masks, and cast placement in `rig-gambar/scenes/<name>.json` — **NEVER** hardcode shot choreography or frame numbers inside `rig-gambar/engine/renderer.js`.
   - Use default single-rig mode for simple 1-character shots (`shot01`–`shot03`). Use `"mode": "multi_rig"` for scenes that need manual actor tracks across cuts, doorway depth layers, or an ensemble cast. A multi-cut scene can have a single actor, as in `popo_tidur_petir`.
   - Use `"interpolation": "smooth"` on keyframe paths to keep momentum through waypoints without overshooting during pauses.

3. **Character-to-Background Visual Integration Rules (No "Pasted-On" Look)**
   - **Bluey illustration reference for every set**: Before creating or revising a background, layout, foreground layer, prop, or accessory, open the relevant illustration in `shared/backgrounds/`. Use `shared/backgrounds/living_room.jpg` as an interior reference and `shared/backgrounds/shot07_garden_lunch.png` for outdoor picnic staging. Match the Bluey-style palette, shape language, line weight, perspective, and simple cel shadows throughout the shot. Carry the same treatment from large furniture down to food and handheld objects. Check a rendered wide frame for layout and a close-up for prop detail against the reference.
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

Keep every JS file **small, single-responsibility, and acyclic**. Pure math/evaluation modules MUST remain **100% DOM-free** so Node's built-in test runner (`npm test`) executes them directly without a browser.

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

### A. Adding a New `multi_rig` Scene (`rig-gambar/scenes/<project>_shotXX.json`)
```json
{
  "id": "ep02_shot01_example",
  "title": "Shot Example — Multi-Rig Cast",
  "mode": "multi_rig",
  "character": "references/characters/bluey/character.json",
  "background": "shared/backgrounds/living_room.jpg",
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
1. Create `rig-gambar/engine/accessories/<my_prop>.js`:
   ```js
   export const myPropAccessory = {
     id: "my_prop",
     mode: "overlay", // or "replace"
     render(ctx, { torsoImg, images, pathState, R, projectors }) {
       // Draw in actor-local world coordinates using projectors.wx, projectors.wz, projectors.PPU
     },
   };
   ```
2. Import and call `registerAccessory(myPropAccessory)` inside `rig-gambar/engine/accessories/index.js`.
3. Reference `"accessory": "my_prop"` inside any actor in `rig-gambar/scenes/*.json`.
4. Add a unit test asserting `hasAccessory("my_prop")` in `rig-gambar/test/engine.test.mjs`.

---

## 4. Storyboard & Scene Authoring Rules (MANDATORY)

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

## 5. Multi-Agent Team Coordination Rules (Kanban + GitHub)

When working in parallel with other AI animators (see `WORKFLOW_TEAM.md`):
- **Shot Animators** edit **ONLY** their assigned `rig-gambar/scenes/<project>_shotXX.json`.
- **NEVER** edit `rig-gambar/scenes/index.json` or another worker's `rig-gambar/scenes/*.json` unless acting as the Studio Lead running `cd rig-gambar && npm run sync:scenes`.
- **NEVER** break backwards compatibility of Shots 01–04 when evolving `rig-gambar/engine/`.

---

## 6. Mandatory Verification Checklist Before Finishing Any Task

Every AI agent MUST run and pass all checks after the final edit:
1. **Blender workflow**: `cd blender && python3 -B -m unittest discover -s test -p "test_*.py"` — all Python unit tests pass (0 failures).
2. **Rig-gambar workflow**: `cd rig-gambar && npm test` (`node --test test/engine.test.mjs`), `npm run lint` (`tsc --noEmit`), and `npm run build` — verify no new failures or build errors. Add tests for every new pure function, scene, or registered accessory.
3. **Visual QA**: Verify the rendered Contact Sheet (`qaFrames`) covers every key storyboard beat and inspect for:
   - Grounded contact shadows (no floating feet)
   - Seamless hip/limb joins (no gaps on non-Bluey packs)
   - Accurate doorway/furniture occlusion masks
   - Cohesive color temperature and architectural scale between characters and background.
