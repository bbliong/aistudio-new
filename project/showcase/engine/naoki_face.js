/** Shape keys on the curved face share a neutral drawing. Keep mixes convex so
 * teeth, tongue and eye contours cannot turn inside out during transitions. */
export function naokiPerformance(clip, progress, seconds, face, mouth, hand) {
  const clamp = (v) => Math.max(0, Math.min(1, v));
  const u = progress;
  const accent = clamp(Math.min((u - .15) * 5, (.89 - u) * 5));
  const mood = face?.mood;
  const amount = face?.intensity ?? 0;
  const blink = clamp(1 - Math.abs(seconds % 3.1 - 1.65) * 11);
  const looks = /glance|gaze|follow_ball|focus_art|invite_lr|door_peek/.test(clip);
  const x = face ? (face.eyeLookX ?? 0) / .055 : looks ? -Math.sin(2 * Math.PI * u) : 0;
  const y = (face?.eyeLookY ?? 0) / .045;
  const smile = Boolean(face?.eyesClosed) || (!face && /laugh_together/.test(clip) && accent > .5);
  const eyes = {};
  for (const side of ["L", "R"]) {
    const top = 1 - (face?.["blinkTop" + side] ?? 1);
    const lower = 1 - (face?.["blinkBot" + side] ?? .9) / .9;
    const close = smile ? 0 : mood === "cry" && amount > .72 ? 1 :
      face ? clamp(top + lower * .22) :
      /_wake$/.test(clip) ? clamp(1 - (u - .25) * 6) : /_stretch$/.test(clip) ? accent : blink;
    const squint = smile ? 0 : Math.min(1 - close, face?.["squnt" + side] ?? 0);
    const gaze = (1 - close) * (1 - .6 * squint);
    eyes[side] = {
      Blink: close, SmileLid: Number(smile), Squint: squint,
      LookLeft: clamp(-x) * gaze, LookRight: clamp(x) * gaze,
      LookUp: clamp(y) * gaze, LookDown: clamp(-y) * gaze,
      Happy: mood === "laugh" ? amount : 0, Angry: mood === "angry" ? amount : 0,
      Worry: ["cry", "sad", "fear", "shy"].includes(mood) ? amount : (face?.worry ?? 0),
      Tears: mood === "cry" ? amount : mood === "sad" ? amount * 0.45 : 0, Flush: mood === "shy" ? amount : 0,
    };
  }
  let lips = mouth ?? {};
  if (!mouth && /_stretch$/.test(clip)) lips = { "Jaw Open": accent };
  if (!mouth && /_wake$/.test(clip)) lips = { "Mouth O": accent, Smile: 1 - accent };
  if (!mouth && /laugh_together/.test(clip)) lips = { Laugh: accent };
  if (!mouth && /talk|answer/.test(clip)) lips = { "Mouth A": .8 * Math.abs(Math.sin(seconds * 10)) };
  const sum = Math.max(1, Object.values(lips).reduce((a,b) => a+b, 0));
  lips = Object.fromEntries(Object.entries(lips).map(([k,v]) => [k,v/sum]));
  const hands = hand ?? (/point/.test(clip) ? { Tunjuk: accent } :
    /catch|cradle|book|carry|lift|push_chair/.test(clip) ? { Genggam: .7 * accent } :
    /present|explain|palms|stretch/.test(clip) ? { Buka: .9 * accent } : {});
  return { eyes, lips, hands };
}

/** Naoki v2 flat keeps the stock eyes until a closed expression takes over. */
export function flatNaokiExpression(face, mouth) {
  const cry = face?.mood === "cry" ? Math.max(0, Math.min(1, face.intensity ?? 0)) : 0;
  const closed = cry > .72 || Boolean(face?.eyesClosed);
  const lid = closed ? (cry > 0 ? "Garis tangis" : "Garis tawa") : null;
  return {
    cry, lid, tears: cry > .45,
    mouth: cry && mouth ? {
      ...mouth,
      "Jaw Open": .55 * cry,
      Frown: Math.max(mouth.Frown ?? 0, cry),
    } : mouth,
  };
}
