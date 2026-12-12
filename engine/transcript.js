/**
 * Pure transcript data model, timecode formatting, scene defaults, and TXT/SRT export helpers.
 * Decoupled from DOM and network so it can be unit-tested deterministically with `node:test`.
 */

export const TTS_VOICES = [
  { id: "Puck", label: "Puck (Ceria · Anak/Muda)" },
  { id: "Kore", label: "Kore (Ramah · Cerah)" },
  { id: "Charon", label: "Charon (Hangat · Kalem)" },
  { id: "Zephyr", label: "Zephyr (Lembut · Narator)" },
  { id: "Fenrir", label: "Fenrir (Tegas · Enerjik)" },
];

export const SPEAKER_PROFILES = {
  Oren: {
    color: "#f59e0b",
    voiceName: "Puck",
    voiceStyle: "Suara kucing betina kecil yang ceria, polos, dan ekspresif dalam bahasa Indonesia santai",
  },
  Belang: {
    color: "#334155",
    voiceName: "Kore",
    voiceStyle: "Suara kucing betina sedang yang hangat, lembut, dan bersahabat dalam bahasa Indonesia",
  },
  Bambang: {
    color: "#eab308",
    voiceName: "Charon",
    voiceStyle: "Suara kakak jantan besar yang hangat, ramah, dan tenang dalam bahasa Indonesia natural",
  },
  Bluey: {
    color: "#60a5fa",
    voiceName: "Kore",
    voiceStyle: "Suara karakter kartun yang ceria, santai, dan bersahabat dalam bahasa Indonesia",
  },
  Ido: {
    color: "#92400e",
    voiceName: "Puck",
    voiceStyle: "Suara kucing betina kecil yang lincah, menggemaskan, dan antusias dalam bahasa Indonesia santai",
  },
  Ireng: {
    color: "#475569",
    voiceName: "Charon",
    voiceStyle: "Suara kucing jantan yang santai, tenang, dan hangat dalam bahasa Indonesia natural",
  },
  Cupi: {
    color: "#38bdf8",
    voiceName: "Kore",
    voiceStyle: "Suara kucing betina sedang yang ramah, manis, dan agak mengantuk dalam bahasa Indonesia santai",
  },
  Poncat: {
    color: "#f97316",
    voiceName: "Fenrir",
    voiceStyle: "Suara kucing jantan sedang yang tegas, ceria, dan enerjik dalam bahasa Indonesia",
  },
  Pontu: {
    color: "#64748b",
    voiceName: "Zephyr",
    voiceStyle: "Suara kucing betina sedang yang kalem dan lemah lembut dalam bahasa Indonesia",
  },
  Pupu: {
    color: "#ec4899",
    voiceName: "Puck",
    voiceStyle: "Suara kucing betina kecil yang manis dan menggemaskan dalam bahasa Indonesia santai",
  },
  Narator: {
    color: "#a78bfa",
    voiceName: "Zephyr",
    voiceStyle: "Suara narator kartun anak yang ramah dan hangat dalam bahasa Indonesia",
  },
};

const FALLBACK_SCENE_TRANSCRIPTS = {
  shot01_wave_jump: [
    {
      id: "s1_01",
      speaker: "Bluey",
      start: 0.6,
      end: 3.8,
      text: "Halo teman-teman! Yuk main bareng aku hari ini!",
    },
    {
      id: "s1_02",
      speaker: "Bluey",
      start: 5.2,
      end: 7.8,
      text: "Siap-siap ya... satu, dua, tiga, lompat! Hore!",
    },
  ],
  shot02_run_zoom: [
    {
      id: "s2_01",
      speaker: "Bluey",
      start: 0.4,
      end: 4.5,
      text: "Ayo lari putar keliling ruangan! Tangkap aku kalau bisa!",
    },
    {
      id: "s2_02",
      speaker: "Bluey",
      start: 7.2,
      end: 11.2,
      text: "Hehe, akhirnya sampai juga di depan sini! Seru banget kan?",
    },
  ],
  shot03_toycar_table: [
    {
      id: "s3_01",
      speaker: "Bluey",
      start: 0.5,
      end: 4.0,
      text: "Wah, mobil-mobilanku ada di atas meja kopi!",
    },
    {
      id: "s3_02",
      speaker: "Bluey",
      start: 5.5,
      end: 9.2,
      text: "Ngeeeng! Mobil kuning siap meluncur cepat!",
    },
  ],
  shot03_toycar_natural: [
    {
      id: "s3n_01",
      speaker: "Bluey",
      start: 0.6,
      end: 4.2,
      text: "Eh, itu dia mobil-mobilan favoritku! Ambil pelan-pelan ah.",
    },
    {
      id: "s3n_02",
      speaker: "Bluey",
      start: 6.0,
      end: 9.5,
      text: "Yes, dapet! Lihat deh, keren banget kan mobilnya!",
    },
  ],
  shot04_hallway_chase: [
    {
      id: "s4_01",
      speaker: "Oren",
      start: 0.5,
      end: 3.4,
      text: "Kak Bluey, tunggu aku! Jangan lari cepat-cepat dong!",
    },
    {
      id: "s4_02",
      speaker: "Bluey",
      start: 3.8,
      end: 6.8,
      text: "Hehe, ayo kejar Oren! Siapa cepat dia menang!",
    },
    {
      id: "s4_03",
      speaker: "Bambang",
      start: 7.2,
      end: 9.8,
      text: "Hati-hati di lorong ya, jangan sampai jatuh!",
    },
  ],
};

export function getSpeakerProfile(speaker) {
  return SPEAKER_PROFILES[speaker] || SPEAKER_PROFILES.Narator;
}

export function getSceneTranscript(sceneMeta) {
  if (!sceneMeta) return [];
  const raw =
    Array.isArray(sceneMeta.transcript) && sceneMeta.transcript.length > 0
      ? sceneMeta.transcript
      : FALLBACK_SCENE_TRANSCRIPTS[sceneMeta.id] || [];

  const cutMap = new Map((sceneMeta.cuts || []).map((c) => [c.id, c.label || c.id]));

  return raw.map((item, idx) => {
    const speaker = item.speaker || "Narator";
    const profile = getSpeakerProfile(speaker);
    const start = Math.max(0, Number(item.start) || 0);
    const end = Math.max(start + 0.4, Number(item.end) || start + 2.0);
    return {
      id: item.id || `line_${String(idx + 1).padStart(2, "0")}`,
      cutId: item.cutId || null,
      cutLabel: item.cutId ? cutMap.get(item.cutId) || item.cutId : null,
      speaker,
      actorId: item.actorId || null,
      color: item.color || profile.color,
      voiceName: item.voiceName || profile.voiceName,
      voiceStyle: item.voiceStyle || profile.voiceStyle,
      start,
      end,
      text: String(item.text || "").trim(),
    };
  });
}

export function getActiveTranscriptLine(lines, t) {
  if (!Array.isArray(lines) || lines.length === 0) return null;
  for (const line of lines) {
    if (t >= line.start && t <= line.end) return line;
  }
  return null;
}

export function formatTimecode(sec) {
  const s = Math.max(0, Number(sec) || 0);
  const mins = Math.floor(s / 60);
  const rem = s - mins * 60;
  return `${String(mins).padStart(2, "0")}:${rem.toFixed(1).padStart(4, "0")}`;
}

export function formatSrtTime(sec) {
  const totalMs = Math.max(0, Math.round((Number(sec) || 0) * 1000));
  const hrs = Math.floor(totalMs / 3600000);
  const mins = Math.floor((totalMs % 3600000) / 60000);
  const secs = Math.floor((totalMs % 60000) / 1000);
  const ms = totalMs % 1000;
  return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")},${String(ms).padStart(3, "0")}`;
}

export function exportTranscriptTxt(sceneTitle, lines) {
  const header = `TRANSKRIP DIALOG — ${sceneTitle || "Puppet Studio 2D"}\n${"=".repeat(48)}\n`;
  const body = (lines || [])
    .map((line, i) => {
      const cutTag = line.cutLabel ? ` (${line.cutLabel})` : "";
      return `${i + 1}. [${formatTimecode(line.start)} - ${formatTimecode(line.end)}]${cutTag}\n   ${line.speaker} [${line.voiceName}]: "${line.text}"`;
    })
    .join("\n\n");
  return `${header}\n${body}\n`;
}

export function exportTranscriptSrt(lines) {
  return (lines || [])
    .map(
      (line, i) =>
        `${i + 1}\n${formatSrtTime(line.start)} --> ${formatSrtTime(line.end)}\n${line.speaker}: ${line.text}`,
    )
    .join("\n\n") + "\n";
}
