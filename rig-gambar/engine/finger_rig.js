/**
 * Rig jari per-jari (rollout proof v2 tangan chubby megar).
 *
 * State jari: { Thumb|Index|Middle|Pinky: { curl: 0..1, spread: derajat } }
 * Konvensi spread mengikuti Blender `finger_rig_trial.py` tangan kiri:
 * ibu jari/telunjuk positif = menjauhi tengah, kelingking negatif =
 * menjauhi tengah, ibu jari negatif besar = melipat melintasi telapak.
 * Tanda dibalik otomatis untuk tangan kanan saat diterapkan ke tulang.
 * Curl 1 = tekukan penuh ruas pangkal 72° + ruas ujung 62°
 * (ibu jari 62° + 54°), persis pose proof yang disetujui user.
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

// Nama morph lama -> preset tulang jari (tombol lama tetap berfungsi).
const LEGACY_PRESET = {
  Kepal: "Mengepal",
  Buka: "Terbuka",
  Tunjuk: "Menunjuk",
  Genggam: "Menggenggam",
  Santai: "Santai",
};

export function fingerPreset(name) {
  const preset = FINGER_PRESETS[name];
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
export function resolveFingerState(override) {
  if (!override) return null;
  if (override.fingers) {
    const base = fingerPreset(override.preset || "Terbuka");
    for (const name of FINGER_NAMES) {
      const v = override.fingers[name];
      if (!v) continue;
      if (Number.isFinite(v.curl)) base[name].curl = Math.max(-0.2, Math.min(1, v.curl));
      if (Number.isFinite(v.spread)) base[name].spread = Math.max(-50, Math.min(30, v.spread));
    }
    return base;
  }
  if (override.preset) return fingerPreset(override.preset);
  const legacy = Object.entries(LEGACY_PRESET).filter(([k]) => Number(override[k]) > 0);
  if (!legacy.length) {
    // Override kosong {} = pose manual netral (Santai), bukan otomatis.
    return Object.keys(override).length === 0 ? fingerPreset("Santai") : null;
  }
  const state = fingerPreset("Santai");
  for (const [morph, presetName] of legacy) {
    const w = Math.max(0, Math.min(1, Number(override[morph])));
    const target = FINGER_PRESETS[presetName];
    for (const name of FINGER_NAMES) {
      state[name].curl += (target[name].curl - state[name].curl) * w;
      state[name].spread += (target[name].spread - state[name].spread) * w;
    }
  }
  return state;
}

/** Sudut tekuk (derajat, positif = menekuk) ruas 1 & 2 untuk satu jari. */
export function fingerCurlDegrees(name, curl) {
  const max = name === "Thumb" ? [62, 54] : [72, 62];
  return [curl * max[0], curl * max[1]];
}
