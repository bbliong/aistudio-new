/**
 * Pure, DOM-free Automatic SFX Planner & FFmpeg Audio Mix Graph Builder.
 *
 * Reads declarative scene timelines (`cuts`, `actors`, `lightning`, `captionCues`, `sfxCues`),
 * schedules non-overlapping sound effects (`>= 0.18s` spacing, role-prioritized),
 * and produces FFmpeg filter graphs for voice + SFX + background music mixing.
 */

export const SFX_SOUNDS = Object.freeze({
  whoosh:  { file: "whoosh-1.wav", role: "transition" },
  whoosh2: { file: "whoosh-2.wav", role: "transition" },
  swoosh:  { file: "whoosh-3.wav", role: "transition" },
  click:   { file: "click.wav",    role: "kit" },
  tick:    { file: "click.wav",    role: "subtle" },
  pop:     { file: "pop.wav",      role: "soft" },
  ting:    { file: "ting.wav",     role: "soft" },
  camera:  { file: "camera.wav",   role: "impact" },
  snap:    { file: "snap.wav",     role: "impact" },
  break:   { file: "break.wav",    role: "impact" },
  hit:     { file: "hit.wav",      role: "impact" },
  drop:    { file: "drop.wav",     role: "subtle" },
});

const ROLE_RANK = Object.freeze({
  impact: 4,
  transition: 3,
  soft: 2,
  kit: 1.5,
  subtle: 1,
});

const WHOOSH_CYCLE = ["whoosh", "whoosh2", "swoosh"];
const BIG_SLAM_CYCLE = [
  { name: "camera", pitch: 0 },
  { name: "camera", pitch: 2 },
  { name: "break",  pitch: 0 },
  { name: "camera", pitch: -2 },
  { name: "snap",   pitch: 0 },
  { name: "break",  pitch: -2 },
];

/**
 * Collect normalized SFX candidate events from a declarative Puppet Studio scene JSON.
 */
export function collectSceneSfxEvents(sceneConfig) {
  if (!sceneConfig || sceneConfig.sfx === false) return [];
  const events = [];
  const fps = sceneConfig.fps || 30;

  // 1. Cut transitions (location change or sharp camera jump)
  const cuts = Array.isArray(sceneConfig.cuts) ? sceneConfig.cuts : [];
  for (let i = 0; i < cuts.length; i++) {
    const cut = cuts[i];
    const cam = cut.camera || {};
    const focusX = cam.focusX ?? cam.startFocusX ?? cam.keyframes?.[0]?.focusX ?? 540;
    const focusY = cam.focusY ?? cam.startFocusY ?? cam.keyframes?.[0]?.focusY ?? 540;
    const zoom = cam.zoom ?? cam.startZoom ?? cam.keyframes?.[0]?.zoom ?? 1;
    events.push({
      kind: "cut",
      key: `cut:${cut.id || i}:${(cut.start ?? 0).toFixed(3)}`,
      at: cut.start ?? 0,
      background: cut.background || sceneConfig.background || "",
      cam: [focusX, focusY, zoom],
    });
  }

  // 2. Lightning strikes
  const lightningKfs = sceneConfig.lightning?.keyframes ?? [];
  if (lightningKfs.length > 0) {
    let peak = null;
    for (const kf of lightningKfs) {
      if ((kf.intensity ?? 0) >= 0.75 && (!peak || kf.intensity > peak.intensity)) {
        peak = kf;
      }
    }
    if (peak) {
      events.push({
        kind: "sfx",
        key: `lightning:${peak.t.toFixed(3)}`,
        at: peak.t + 0.12,
        name: "break",
        what: "lightning_thunder",
        gain: -2,
        pitch: -3,
      });
    }
  }

  // 3. Actor entrances, jumps, and key triggers
  for (const actor of sceneConfig.actors ?? []) {
    const id = actor.id || "actor";
    if ((actor.start ?? 0) > 0.08) {
      events.push({
        kind: "pop",
        key: `enter:${id}:${actor.start.toFixed(3)}`,
        at: actor.start,
        name: actor.label || id,
      });
    }
    for (const [jIdx, j] of (actor.choreography?.jumps ?? []).entries()) {
      const airStart = j.airStart ?? j[1] ?? j.t;
      const airEnd = j.airEnd ?? j[2];
      if (Number.isFinite(airStart)) {
        events.push({ kind: "sfx", key: `jump:${id}:${jIdx}`, at: airStart, name: "swoosh", what: `${id} jump`, gain: -5 });
      }
      if (Number.isFinite(airEnd)) {
        events.push({ kind: "sfx", key: `land:${id}:${jIdx}`, at: airEnd, name: "drop", what: `${id} land`, gain: -4 });
      }
    }
    for (const [tIdx, trig] of (actor.acting?.triggers ?? []).entries()) {
      if (trig.sfx && SFX_SOUNDS[trig.sfx]) {
        events.push({
          kind: "sfx",
          key: `trig:${id}:${tIdx}:${trig.sfx}`,
          at: trig.t ?? 0,
          name: trig.sfx,
          what: `${id}:${trig.type || trig.sfx}`,
          gain: trig.sfxGain ?? -3,
          pitch: trig.sfxPitch ?? 0,
        });
      } else if (trig.type === "alert_look" || trig.type === "sofa_vault" || trig.type === "tumble_flop") {
        const sfxName = trig.type === "alert_look" ? "pop" : "drop";
        events.push({
          kind: "sfx",
          key: `trig_auto:${id}:${tIdx}:${trig.type}`,
          at: trig.t ?? 0,
          name: sfxName,
          what: `${id}:${trig.type}`,
          gain: -4,
        });
      }
    }
  }

  // 4. Caption impacts (`bigWords` or explicit `captionCues` with `big: true`)
  for (const [cIdx, cue] of (sceneConfig.captionCues ?? []).entries()) {
    if (cue.big) {
      events.push({
        kind: "big",
        key: `big:${cIdx}:${(cue.start ?? 0).toFixed(3)}`,
        at: cue.start ?? 0,
        text: cue.text || "",
      });
    }
  }
  const bigWords = new Set((sceneConfig.captions?.bigWords ?? []).map((w) => String(w).toLowerCase()));
  if (bigWords.size > 0 && Array.isArray(sceneConfig.transcript)) {
    for (const [lIdx, line] of sceneConfig.transcript.entries()) {
      const words = String(line.text || "").trim().split(/\s+/).filter(Boolean);
      const start = line.start ?? 0;
      const dur = Math.max(0.1, (line.end ?? start + 0.5) - start);
      words.forEach((word, wIdx) => {
        const clean = word.replace(/[^a-zA-Z0-9]/g, "").toLowerCase();
        if (bigWords.has(clean)) {
          events.push({
            kind: "big",
            key: `big_tr:${lIdx}:${wIdx}:${clean}`,
            at: start + (wIdx / Math.max(1, words.length)) * dur,
            text: word,
          });
        }
      });
    }
  }

  // 5. Explicit `scene.sfxCues`
  for (const [sIdx, cue] of (sceneConfig.sfxCues ?? []).entries()) {
    const at = Number.isFinite(cue.frame) ? (cue.frame - 1) / fps : (cue.t ?? 0);
    events.push({
      kind: "sfx",
      key: `cue:${sIdx}:${cue.name}:${at.toFixed(3)}`,
      at,
      name: cue.name,
      what: cue.what ?? cue.name,
      gain: cue.gain ?? 0,
      pitch: cue.pitch ?? 0,
    });
  }

  return events;
}

/**
 * Resolve candidate events into a clean, non-overlapping SFX schedule.
 */
export function planSceneSfx(events = [], { placeJumpPx = 320, minGapSec = 0.18, sfxBaseDir = "assets/sfx" } = {}) {
  const firstByKey = new Map();
  for (const e of events) {
    if (e?.key && !firstByKey.has(e.key)) firstByKey.set(e.key, e);
  }
  const sorted = [...firstByKey.values()].sort((a, b) => (a.at ?? 0) - (b.at ?? 0));

  const out = [];
  let prevBg = null;
  let prevCam = null;
  let whooshIdx = 0;
  let slamIdx = 0;

  const pushSfx = (what, at, name, extra = {}) => {
    const spec = SFX_SOUNDS[name];
    if (!spec) return;
    out.push({
      what,
      at: Number(Math.max(0, at).toFixed(3)),
      name,
      file: `${sfxBaseDir.replace(/\/+$/, "")}/${spec.file}`,
      role: spec.role,
      gain: extra.gain ?? 0,
      pitch: extra.pitch ?? 0,
      ...(extra.cut ? { cut: true } : {}),
    });
  };

  for (const e of sorted) {
    if (e.kind === "cut") {
      const bgChanged = prevBg !== null && e.background !== prevBg;
      const camMoved =
        prevCam &&
        e.cam &&
        (Math.hypot((e.cam[0] - prevCam[0]), (e.cam[1] - prevCam[1])) > placeJumpPx ||
          Math.abs((e.cam[2] ?? 1) - (prevCam[2] ?? 1)) > 0.65);
      if (bgChanged || camMoved) {
        pushSfx(`place change (${e.key})`, e.at, WHOOSH_CYCLE[whooshIdx++ % WHOOSH_CYCLE.length], { gain: -3 });
      } else if (prevBg !== null) {
        pushSfx(`cut (${e.key})`, e.at, "tick", { gain: -7, cut: true });
      }
      prevBg = e.background ?? prevBg;
      if (e.cam) prevCam = e.cam;
    } else if (e.kind === "big") {
      const slam = BIG_SLAM_CYCLE[slamIdx % BIG_SLAM_CYCLE.length];
      pushSfx(`big "${e.text}"`, (e.at ?? 0) + 0.05, slam.name, {
        pitch: slam.pitch,
        gain: -2 - Math.min(slamIdx, 3),
      });
      slamIdx++;
    } else if (e.kind === "pop") {
      pushSfx(`${e.name} enters`, (e.at ?? 0) + 0.04, "click", { gain: -4 });
    } else if (e.kind === "sfx" && SFX_SOUNDS[e.name]) {
      pushSfx(e.what ?? e.name, e.at ?? 0, e.name, {
        gain: e.gain ?? 0,
        pitch: e.pitch ?? 0,
      });
    }
  }

  out.sort((a, b) => a.at - b.at);
  for (let i = out.length - 1; i >= 0; i--) {
    if (
      out[i].cut &&
      out.some((other) => other !== out[i] && !other.cut && Math.abs(other.at - out[i].at) < 0.3)
    ) {
      out.splice(i, 1);
    }
  }

  const kept = [];
  for (const s of out) {
    const prev = kept[kept.length - 1];
    if (prev && s.at - prev.at < minGapSec) {
      if ((ROLE_RANK[s.role] ?? 0) > (ROLE_RANK[prev.role] ?? 0)) {
        kept[kept.length - 1] = s;
      }
    } else {
      kept.push(s);
    }
  }
  return kept;
}

/**
 * Build FFmpeg `-filter_complex` expression and extra `-i` file arguments to mix:
 *   optional scene dialogue/audio + optional background music + planned SFX.
 */
export function buildFfmpegAudioMix({
  plan = [],
  durationSec = 10,
  voiceInputIndex = null,
  musicInputIndex = null,
  musicVolume = 0.12,
  firstSfxInputIndex = 1,
}) {
  const filters = [];
  const mixLabels = [];

  if (voiceInputIndex !== null && voiceInputIndex >= 0) {
    filters.push(`[${voiceInputIndex}:a]apad=whole_dur=${durationSec.toFixed(3)}[voice_a]`);
    mixLabels.push("[voice_a]");
  }
  if (musicInputIndex !== null && musicInputIndex >= 0) {
    filters.push(
      `[${musicInputIndex}:a]volume=${Number(musicVolume).toFixed(3)},atrim=0:${durationSec.toFixed(3)}[music_a]`,
    );
    mixLabels.push("[music_a]");
  }

  plan.forEach((s, idx) => {
    const inputIdx = firstSfxInputIndex + idx;
    const delayMs = Math.max(0, Math.round((s.at ?? 0) * 1000));
    const gainDb = (s.gain ?? 0) - 5; // keep SFX cleanly below dialogue
    const pitchFactor = s.pitch ? Math.pow(2, s.pitch / 12) : 1;
    const chain = [];
    if (Math.abs(pitchFactor - 1) > 1e-3) {
      const rate = Math.round(44100 * pitchFactor);
      chain.push(`asetrate=${rate},aresample=44100`);
    }
    chain.push(`volume=${gainDb.toFixed(1)}dB`);
    chain.push(`adelay=${delayMs}|${delayMs}`);
    const lbl = `[sfx_${idx}]`;
    filters.push(`[${inputIdx}:a]${chain.join(",")}${lbl}`);
    mixLabels.push(lbl);
  });

  if (mixLabels.length === 0) return null;
  if (mixLabels.length === 1) {
    const single = mixLabels[0].slice(1, -1);
    filters.push(`[${single}]apad=whole_dur=${durationSec.toFixed(3)}[aout]`);
  } else {
    filters.push(
      `${mixLabels.join("")}amix=inputs=${mixLabels.length}:duration=longest:normalize=0,alimiter=limit=0.95[aout]`,
    );
  }

  return {
    filterComplex: filters.join(";"),
    audioMapLabel: "[aout]",
  };
}
