/**
 * Rig jari per-jari. Nilai spread dalam derajat sebelum pencerminan.
 *
 * State jari: { Thumb|Index|Middle|Pinky: { curl: 0..1, spread: derajat } }
 * Konvensi spread untuk kedua tangan:
 * ibu jari/telunjuk positif = menjauhi tengah, kelingking negatif =
 * menjauhi tengah, ibu jari negatif besar = melipat melintasi telapak.
 * Curl 1 = tekukan penuh ruas pangkal 72° + ruas ujung 62°
 * (ibu jari 62° + 54°).
 */

export const FINGER_NAMES = ["Thumb", "Index", "Middle", "Pinky"];
export const FINGER_LABELS = {
  Thumb: "Ibu Jari",
  Index: "Telunjuk",
  Middle: "Tengah",
  Pinky: "Kelingking",
};

const f = (curl, spread) => ({ curl, spread });

export const FINGER_PRESETS = {
  Santai: { Thumb: f(0.08, 6), Index: f(0.08, 3), Middle: f(0.08, 0), Pinky: f(0.08, -4) },
  Terbuka: { Thumb: f(0, 14), Index: f(0, 9), Middle: f(0, 0), Pinky: f(0, -11) },
  Melambai: { Thumb: f(0.05, 8), Index: f(0.12, 4), Middle: f(0.12, 0), Pinky: f(0.12, -5) },
  Menunjuk: { Thumb: f(0.86, -42), Index: f(-0.08, 6), Middle: f(0.97, 0), Pinky: f(0.97, 0) },
  Mengepal: { Thumb: f(0.47, -38), Index: f(1, 0), Middle: f(1, 0), Pinky: f(1, 0) },
  Menggenggam: { Thumb: f(0.42, -22), Index: f(0.72, 5), Middle: f(0.72, 0), Pinky: f(0.72, -6) },
};

// Siluet telapak Meshy dengan jarak ekstra agar kontur tidak menutup
// celah. Pakai hanya untuk kucing v3, rig Naoki tetap memakai preset v2.
const PAW_PRESETS = {
  Santai: { Thumb: f(0.12, 15), Index: f(0.08, 7), Middle: f(0.12, 0), Pinky: f(0.18, -10) },
  Terbuka: { Thumb: f(0, 28), Index: f(0, 16), Middle: f(0, 0), Pinky: f(0, -19) },
  Melambai: { Thumb: f(0.07, 21), Index: f(0.08, 12), Middle: f(0.14, 2), Pinky: f(0.21, -12) },
  Menunjuk: { Thumb: f(0.85, -48), Index: f(0, 5), Middle: f(1, 0), Pinky: f(0.94, 0) },
  Mengepal: { Thumb: f(0.49, -46), Index: f(1, 0), Middle: f(1, 0), Pinky: f(0.96, 0) },
  Menggenggam: { Thumb: f(0.29, 6), Index: f(0.44, 6), Middle: f(0.56, 0), Pinky: f(0.69, -9) },
};

// Nama morph lama -> preset tulang jari (tombol lama tetap berfungsi).
const LEGACY_PRESET = {
  Kepal: "Mengepal",
  Buka: "Terbuka",
  Tunjuk: "Menunjuk",
  Genggam: "Menggenggam",
  Santai: "Santai",
};

export function fingerPreset(name, rig) {
  const preset = (rig === "v3-paw" ? PAW_PRESETS : FINGER_PRESETS)[name];
  if (!preset) return null;
  return Object.fromEntries(FINGER_NAMES.map((n) => [n, { ...preset[n] }]));
}

/**
 * Normalisasi override tangan apa pun menjadi state jari:
 * - { fingers: {...} } state per jari eksplisit (slider),
 * - { preset: "Menunjuk" },
 * - morph lama { Kepal: 1 } / { Buka: .8 } (diblend dari Santai),
 * - null -> null (otomatis / pose netral megar).
 */
export function resolveFingerState(override, rig) {
  if (!override) return null;
  if (override.fingers) {
    const base = fingerPreset(override.preset || "Terbuka", rig);
    if (!base) return null;
    for (const name of FINGER_NAMES) {
      const v = override.fingers[name];
      if (!v) continue;
      if (Number.isFinite(v.curl)) base[name].curl = Math.max(-0.2, Math.min(1, v.curl));
      if (Number.isFinite(v.spread)) base[name].spread = Math.max(-50, Math.min(30, v.spread));
    }
    return base;
  }
  if (override.preset) return fingerPreset(override.preset, rig);
  const legacy = Object.entries(LEGACY_PRESET).filter(([k]) => Number(override[k]) > 0);
  if (!legacy.length) {
    // Override kosong {} = pose manual netral (Santai), bukan otomatis.
    const keys = Object.keys(override);
    const idle = !keys.length || (rig === "v3-paw" && keys.every(k => Object.hasOwn(LEGACY_PRESET, k)));
    return idle ? fingerPreset("Santai", rig) : null;
  }
  const state = fingerPreset("Santai", rig);
  // Cross-fades in the original two-hand tracks overlap. Normalize them
  // against a fixed neutral pose, keeping sequential blending for v2.
  const total = rig === "v3-paw" ? Math.max(1, legacy.reduce(
    (sum, [k]) => sum + Math.min(1, Number(override[k])), 0)) : 1;
  const neutral = rig === "v3-paw" ? fingerPreset("Santai", rig) : state;
  for (const [morph, presetName] of legacy) {
    const w = Math.max(0, Math.min(1, Number(override[morph]))) / total;
    const target = fingerPreset(presetName, rig);
    for (const name of FINGER_NAMES) {
      state[name].curl += (target[name].curl - neutral[name].curl) * w;
      state[name].spread += (target[name].spread - neutral[name].spread) * w;
    }
  }
  return state;
}

/** Sample Blender Hand.L/R properties on the same clock as the body. */
export function samplePawTrack(library, clip, side, seconds) {
  const channels = library?.clips[clip]?.[side];
  if (!channels) return null;
  const frame = Math.max(0, seconds * library.fps);
  const pose = {};
  for (const [name, values] of Object.entries(channels)) {
    const i = Math.min(Math.floor(frame), values.length - 1);
    pose[name] = values[i] + ((values[i + 1] ?? values[i]) - values[i]) * (frame - i);
  }
  return pose;
}

// Aksen siluet kartun saat telunjuk lurus dan dua jari lain terlipat.
// Nol saat tangan terbuka, mengepal, atau beralih ke pose santai.
export function pawPointAmount(state) {
  const folded = Math.min(state.Middle.curl, state.Pinky.curl);
  return Math.max(0, Math.min(1, (folded - state.Index.curl - 0.45) / 0.49));
}

/** Sudut tekuk (derajat, positif = menekuk) ruas 1 & 2 untuk satu jari. */
export function fingerCurlDegrees(name, curl) {
  const max = name === "Thumb" ? [62, 54] : [72, 62];
  return [curl * max[0], curl * max[1]];
}
