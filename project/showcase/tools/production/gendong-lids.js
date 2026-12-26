import {BLUEY_POPO_SAMPLES, evaluateBlueyPopoSample, evaluateBlueyPopoScene} from "../../engine/bluey_popo_samples.js";

// The same mini-scenes as poncat-samples.mjs. Cut each clip to the acting
// beat, leaving gaze, brows, speech and body on the kitchen performance.
export const lidCues = {
  bambang: [
    [5,7.19,"bored_chinrest"], [9.99,11.95,"cozy_sphinx_chill"],
    [12.02,13.76,"thinking_chin"], [13.8,15.39,"skeptical_side_smirk"],
    [15.45,17.68,"shrug_awkward"], [24.52,26.9,"puzzled_glance_sit"],
    [26.92,28.19,"suspicious_glare"], [28.24,30.6,"nervous_grin"],
    [31.82,33.98,"smug_sly"], [34.26,36.93,"innocent_smile"],
  ],
  ireng: [
    [6.06,7.63,"smug_sly"], [8.53,11.78,"hand_ear_listen"],
    [12.68,15.75,"cheeks_hopeful"], [16.15,16.98,"proud_crossed"],
    [17,17.68,"awkward_wink_grin"], [19.18,20.63,"laugh_belly"],
    [20.78,21.84,"cheeky_smirk_crouch"], [21.86,23.62,"door_peek_suspicious"],
    [24.53,26.59,"surprise_delight_open"], [28.7,30,"bingo_cool_smug"],
    [30.03,31.68,"excited_cheer"], [31.8,33.95,"jump_cheer_star"],
    [34.35,37.59,"excited_cheer"],
  ],
  poncat: [
    [5.94,7.14,"please_face"], [7.16,8.47,"excited_cheer"],
    [9.39,11.4,"thinking_chin"], [12.22,14.26,"cheeks_hopeful"],
    [15.27,17.53,"innocent_coy_clasp"], [19.29,20.5,"laugh_belly"],
    [20.55,22.16,"peek_grin"], [22.24,24.43,"suspicious_glare"],
    [24.51,27.37,"starstruck_awe"], [29.56,31.58,"innocent_smile"],
    [32.08,34.42,"jump_cheer_star"], [34.68,36.78,"excited_cheer"],
    [36.79,38,"closed_cheeky_clasp"],
  ],
};

const ids = new Set(BLUEY_POPO_SAMPLES.map(s => s.id));
for (const cues of Object.values(lidCues)) {
  for (const [,,id] of cues) {
    // The library falls back to please_face for typos. Reject that here.
    if (!ids.has(id)) throw new Error("Ekspresi kelopak tidak ditemukan — " + id);
  }
}

export function sampleLids(role,t,open,score=lidCues) {
  const cue = score[role].find(([start,end])=>t>=start && t<end);
  const controls = {};
  let face;
  if (cue) {
    const [start,end,id] = cue;
    if (!ids.has(id)) throw new Error("Ekspresi kelopak tidak ditemukan — " + id);
    const clip = evaluateBlueyPopoScene(id,(t-start)/(end-start),end-start,{feel:false});

    // The catalogue's recovery blink drives only the top. Use the existing
    // bilateral blink schedule during recovery to avoid a second blink.
    face = clip.envelope.recBlink > .05
      ? evaluateBlueyPopoSample(id, clip.envelope.peak).face
      : clip.face;
  }
  for (const side of ["L","R"]) {
    const top = face?.["blinkTop"+side] ?? 1;
    const bottom = face?.["blinkBot"+side] ?? .9;
    // A catalogue wink still has a small aperture. On the cats the squint
    // morph pulls the lower lid off the seam. Seat both lids at closure.
    const aperture = Math.max(top,bottom);
    const seat = Math.min(1, Math.max(0,(aperture-.10)/.20));
    const weight = open * (1 - (face?.eyesClosed ?? 0)) * seat;
    controls["bluey.BlinkTop"+side] = top * weight;
    controls["bluey.BlinkBottom"+side] = bottom * weight;
    controls["bluey.Squnt"+side] = (face?.["squnt"+side] ?? 0) * weight;
    controls["bluey.KedipBuka"+side] = weight;
    controls["bluey.LashesKedip"+side] = 1-weight;
  }
  return controls;
}
