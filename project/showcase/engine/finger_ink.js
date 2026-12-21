// Finger separator ink strength. The 9dde0bd fix made fingers read as
// separate at normal showcase size, but the user judged the lines too
// tegas (harsh) versus the body outline. Three graded levels; "sedang"
// is the live default. QA can compare levels with ?jari=tegas|sedang|lembut
// without touching code. Geometry gaps from separate_fingers() stay as
// baked, so even "lembut" must not merge back into one lobe.
export const FINGER_INK_LEVELS = {
  tegas: { // persis hasil 9dde0bd
    pawSigma: 0.0055, pawLine: 1.0, pawCrease: 0.55, pawTint: [0.55, 0.40, 0.30],
    haloLim: 0.80, haloStrength: 1.0, naokiLim: 0.95, naokiStrength: 1.0,
    inkMix: 1.0, naokiSide: [0.70, 0.36, 0.28],
  },
  sedang: { // default live: lebih tipis + lebih muda, tetap terbaca
    pawSigma: 0.0043, pawLine: 0.62, pawCrease: 0.36, pawTint: [0.66, 0.52, 0.41],
    haloLim: 0.58, haloStrength: 0.75, naokiLim: 0.62, naokiStrength: 0.75,
    inkMix: 0.75, naokiSide: [0.78, 0.48, 0.38],
  },
  lembut: {
    pawSigma: 0.0036, pawLine: 0.42, pawCrease: 0.24, pawTint: [0.74, 0.61, 0.50],
    haloLim: 0.45, haloStrength: 0.55, naokiLim: 0.48, naokiStrength: 0.55,
    inkMix: 0.60, naokiSide: [0.84, 0.58, 0.47],
  },
};

export function fingerInkLevel() {
  try {
    const q = new URLSearchParams(globalThis.location?.search ?? "").get("jari");
    if (q && FINGER_INK_LEVELS[q]) return q;
  } catch { /* node/test: default */ }
  return "sedang";
}

export const FINGER_INK = FINGER_INK_LEVELS[fingerInkLevel()];
