import { clamp01 } from "./math.js";
import { sampleMouthEnvelopeAt } from "./lipsync.js";

export const VISEMES = ["A", "I", "U", "E", "O", "MBP", "FV", "SZ", "L", "TD"];
export const MOUTH_MOODS = {
  Smile: "Senyum", Grin: "Senyum lebar", Laugh: "Tertawa", Frown: "Cemberut",
  Quiver: "Bibir bergetar", Snarl: "Geram", "Smirk.L": "Seringai kiri", "Smirk.R": "Seringai kanan",
};

const unit = x => clamp01(Number(x) || 0);

// Estimate articulation from amplitude and spectral balance. A waveform alone
// does not disambiguate e.g. M/B/P, which remain explicit animator choices.
export function speechAt(track, seconds) {
  if (!track?.frames?.length || !(track.fps > 0) || seconds < 0 ||
      seconds >= track.frames.length / track.fps) return { open: 0, wide: 0, round: 0 };
  const frames = track.frames;
  if (frames.length === 1) {
    const [open, wide, round] = frames[0];
    return { open, wide, round };
  }
  return sampleMouthEnvelopeAt(seconds, (frames.length - 1) / track.fps, frames);
}

// A convex combination keeps teeth, outline and tongue inside the same mouth.
// "clip" preserves the jaw keyed in Blender. A manual viseme or PCM overrides it.
export function mouthWeights(control = {}, jaw = 0, seconds = 0) {
  if (control.face) {
    const face = control.face;
    const shapes = { A: Math.max(face.mouthA ?? 0, face.mouthA2 ?? 0),
      I: face.mouthI, U: face.mouthU, E: face.mouthE, O: face.mouthO };
    const strongest = Object.keys(shapes).sort((a,b) => unit(shapes[b]) - unit(shapes[a]))[0];
    const sad = unit(face.sad);
    const happy = Math.max(unit(face.smile), unit(face.mouthWide));
    control = {
      viseme: unit(shapes[strongest]) ? strongest : "rest", strength: shapes[strongest],
      mood: sad > happy ? "Frown" : face.mouthWide > .3 ? "Grin" : "Smile",
      intensity: Math.max(sad, happy),
    };
  }
  const { viseme = "clip", mood, audio } = control;
  const weights = {};
  const add = (name, w) => {
    if (w > 0) weights[name] = (weights[name] || 0) + w;
  };
  const emotion = Object.hasOwn(MOUTH_MOODS, mood) ? unit(control.intensity ?? 1) : 0;
  const speech = audio ? unit(audio.open) : VISEMES.includes(viseme) ? unit(control.strength ?? 1) : 0;
  const opening = viseme === "clip" && !audio ? unit(jaw) : speech;
  const mix = emotion * (1 - opening * .70);
  if (mood === "Quiver") {
    const vibrato = .5 + .5 * Math.sin(seconds * Math.PI * 12);
    add("Quiver", mix * vibrato);
    add("Frown", mix * (1 - vibrato));
  } else add(mood, mix);

  const free = 1 - mix;
  if (audio) {
    const round = unit(audio.round * 1.45);
    const wide = unit(audio.wide * 1.6) * (1 - round);
    const amount = speech * free;
    add("Mouth U", amount * round * (1 - speech));
    add("Mouth O", amount * round * speech);
    add("Mouth I", amount * wide * (1 - speech));
    add("Mouth E", amount * wide * speech);
    add("Mouth A", amount * (1 - wide - round));
    add("Mouth MBP", free * (1 - speech));
  } else if (viseme === "clip") {
    add("Jaw Mid", free * (1 - Math.abs(2 * opening - 1)));
    add("Jaw Open", free * Math.max(0, 2 * opening - 1));
  } else if (VISEMES.includes(viseme)) {
    add("Mouth " + viseme, speech * free);
  }
  return weights;
}
