import { clamp01, mix, plateauC2, smootherstep } from "./math.js";
import { mouthWeights } from "./halo_mouth.js";

export const POPO_EMOTIONS = {
  joy: "Senang", laugh: "Tertawa", curious: "Penasaran", surprise: "Kaget",
  worried: "Khawatir", shy: "Malu", annoyed: "Kesal", mischief: "Jahil",
};

// Anatomical left and right. Gaze offsets use thousandths of a UV, brow lift
// uses thousandths of a rig unit, and bone rotations use degrees.
const poses = {
  joy: {gaze:[0,4], lids:[0,0,.30], brows:[23,18,4,4], head:[-3,0,-3], ears:[5,4], mouth:"Smile"},
  laugh: {gaze:[0,2], lids:[0,0,.47], brows:[29,29,2,2], head:[-7,0,4], ears:[-8,-8], mouth:"Laugh"},
  curious: {gaze:[14,11], lids:[.02,.08,.03], brows:[38,-6,9,-7], head:[-3,6,-9], ears:[11,-9], mouth:"Smile"},
  surprise: {gaze:[8,14], lids:[0,0,0], brows:[46,46,2,2], head:[-7,3,0], ears:[12,12], mouth:"O"},
  worried: {gaze:[-5,-10], lids:[.10,.10,.13], brows:[5,5,-25,-25], head:[8,-3,-4], ears:[-23,-20], mouth:"Frown"},
  shy: {gaze:[-20,-19], lids:[.18,.14,.19], brows:[5,14,-7,-9], head:[7,5,7], ears:[-10,-17], mouth:"Smile"},
  annoyed: {gaze:[-12,1], lids:[.37,.34,.15], brows:[-17,-17,24,24], head:[4,-5,3], ears:[-27,-24], mouth:"Snarl"},
  mischief: {gaze:[17,3], lids:[.10,.36,.22], brows:[28,-19,-6,13], head:[3,6,-5], ears:[6,-15], mouth:"Smirk.L"},
};

// Pick onsets, not every open jaw frame. A long vowel produces a single nod.
export function speechAccents(track) {
  const events = [];
  if (!track?.frames?.length || !(track.fps > 0)) return events;
  let armed = true;
  for (let i=0; i<track.frames.length; i++) {
    const open = track.frames[i][0];
    if (open < .18) armed = true;
    const t = i / track.fps;
    if (armed && open >= .42 && t - (events.at(-1)?.t ?? -1) > .32) {
      const peak = Math.max(open, track.frames[i+1]?.[0] ?? 0, track.frames[i+2]?.[0] ?? 0);
      events.push({t, power:clamp01(peak)});
      armed = false;
    }
  }
  return events;
}

const bell = (time, onset, peak, end) =>
  smootherstep(onset, peak, time) * (1 - smootherstep(peak, end, time));

// Stateless sampling is important when the editor jumps backwards or repeats a frame.
export function popoExpression({cues, seconds = 0, cueTime = seconds, intensity = 1, accents = []} = {}) {
  const gain = clamp01(intensity);
  if (!gain || !cues?.length) return null;
  const index = cues.findLastIndex(([t]) => t <= cueTime);
  if (index < 0) return null;
  const [start, name] = cues[index];
  const to = poses[name];
  if (!to) return null;
  const from = poses[cues[index-1]?.[1]] || to;
  const time = cueTime - start;
  const between = (key, delay, end) => {
    const progress = smootherstep(delay, end, time);
    return to[key].map((v, i) => gain * mix(from[key][i], v, progress));
  };
  const gaze = between("gaze", 0, .075);
  const lids = between("lids", .028, .16);
  const brows = between("brows", .028, .18);
  const head = between("head", .085, .30);
  const ears = between("ears", .115, .32);
  const tips = between("ears", .17, .39).map(v => v*.48);
  const reaction = bell(time, 0, .14, .44);
  const accent = accents.findLast(event => event.t <= seconds + .09);
  const dt = accent ? seconds - accent.t : 1;
  const power = accent?.power ?? 0;
  const lift = power * bell(dt, -.09, .015, .24);
  const nod = power * (bell(dt, -.06, .105, .28) - .34 * bell(dt, .14, .25, .43));
  const flick = power * bell(dt, .04, .18, .36);
  const laugh = name === "laugh";
  const chuckle = laugh ? Math.sin(2*Math.PI*3.2*time) * (1-smootherstep(.55,1.1,time)) : 0;
  const dart = bell(time, .81, .89, 1.26);
  gaze[0] += gain * (reaction*4 - dart*7);
  brows[0] += gain * (lift*14 + reaction*8);
  brows[1] += gain * (lift*10 + reaction*8);
  head[0] += gain * (nod*3.8 + chuckle*3.3 + .9*Math.sin(time*3.8));
  head[1] += gain * (reaction*1.6 - 2*bell(time,.89,1.07,1.45));
  ears[0] += gain * (flick*4.8 + 4*bell(time,.22,.31,.49));
  ears[1] += gain * (flick*2.3 + 3*bell(time,.25,.35,.53));
  tips[0] += gain * (5*bell(time,.30,.40,.58) - flick*2);
  tips[1] += gain * 3*bell(time,.34,.44,.61);
  const remaining = (cues[index+1]?.[0] ?? Infinity) - cueTime;
  const closing = Math.min(1,gain*1.25) * smootherstep(0,.12,remaining);
  const blink = closing * bell(time % 3.42, 1.43, 1.495, 1.60);
  const smile = closing *
    (laugh ? plateauC2(.015,.13,.64,.83,time) :
    name === "joy" ? plateauC2(.28,.36,.42,.54,time) : 0);
  return {name, gain, gaze, lids, brows, head, ears, tips, smile, blink,
    previous:from.mouth, mouth:to.mouth, progress:smootherstep(.055,.205,time)};
}

// Crossfade complete weight sets, preserving the selected viseme and speech timing.
export function emotionalMouth(control, jaw, seconds, pose) {
  const manual = !control.audio && control.viseme && control.viseme !== "clip";
  if (!pose || control.mood || manual) return mouthWeights(control, jaw, seconds);
  const sample = key => {
    if (key === "O") {
      if (control.audio) {
        return mouthWeights({...control, audio:{...control.audio, round:.78}}, jaw, seconds);
      }
      return mouthWeights({viseme:"O", strength:.90}, jaw, seconds);
    }
    if (!control.audio && ["Frown","Snarl","Smirk.L"].includes(key)) {
      // The baked jaw has upturned corners. Retain its opening rhythm with
      // a neutral vowel instead so the negative emotions stay readable.
      const part = clamp01(jaw) * .48;
      return {[key]:1-part,"Mouth A":part};
    }
    const weights = mouthWeights({...control, mood:key, intensity:.84}, jaw, seconds);
    if (control.audio && (key === "Laugh" || key === "Snarl")) {
      // Keep the emotion at a breath, closing the lips instead of freezing them open.
      const rest = key === "Laugh" ? "Smile" : "Frown";
      const closed = (weights[key] ?? 0) * (1 - control.audio.open);
      weights[key] -= closed;
      weights[rest] = closed;
    }
    return weights;
  };
  const base = mouthWeights(control, jaw, seconds);
  const a = sample(pose.previous);
  const b = sample(pose.mouth);
  const out = {};
  for (const k of new Set([...Object.keys(base), ...Object.keys(a), ...Object.keys(b)])) {
    const w = mix(base[k] ?? 0, mix(a[k] ?? 0, b[k] ?? 0, pose.progress), pose.gain);
    if (w > 0) out[k] = w;
  }
  return out;
}
