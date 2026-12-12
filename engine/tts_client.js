/**
 * Client-side Gemini TTS voiceover manager for Puppet Studio 2D.
 * Calls server-side `/api/tts`, caches decoded WAV Blob URLs per line/voice/text signature,
 * and synchronizes character dialogue audio with timeline playback.
 */

function base64ToWavUrl(base64, mimeType = "audio/wav") {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: mimeType });
  return URL.createObjectURL(blob);
}

export function lineSignature(line) {
  return `${line.id}|${line.voiceName}|${line.voiceStyle || ""}|${(line.text || "").trim()}`;
}

export function createTtsController({ onStateChange } = {}) {
  /** @type {Map<string, { url: string, sig: string, voiceName: string }>} */
  const clipsByLineId = new Map();
  /** @type {Set<string>} */
  const pendingLineIds = new Set();
  /** @type {Set<string>} */
  const triggeredInPass = new Set();

  let currentAudio = null;
  let playingLineId = null;
  let lastSyncT = -1;
  let audioEnabled = true;

  const notify = () => {
    if (typeof onStateChange === "function") onStateChange();
  };

  function getClip(line) {
    if (!line) return null;
    const entry = clipsByLineId.get(line.id);
    if (!entry) return null;
    return entry.sig === lineSignature(line) ? entry : null;
  }

  function isPending(lineId) {
    return pendingLineIds.has(lineId);
  }

  function getPlayingLineId() {
    return playingLineId;
  }

  function isAudioEnabled() {
    return audioEnabled;
  }

  function setAudioEnabled(next) {
    audioEnabled = Boolean(next);
    if (!audioEnabled) stopAudio();
    notify();
  }

  function stopAudio() {
    if (currentAudio) {
      currentAudio.pause();
      currentAudio.currentTime = 0;
      currentAudio = null;
    }
    playingLineId = null;
    notify();
  }

  function resetPass() {
    triggeredInPass.clear();
    lastSyncT = -1;
  }

  async function generateLine(line) {
    const existing = getClip(line);
    if (existing) return existing;

    const text = (line.text || "").trim();
    if (!text) {
      throw new Error("Teks dialog tidak boleh kosong.");
    }

    pendingLineIds.add(line.id);
    notify();

    try {
      const resp = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text,
          voiceName: line.voiceName,
          style: line.voiceStyle,
          speaker: line.speaker,
        }),
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        throw new Error(data.error || `Gagal membuat TTS (HTTP ${resp.status}).`);
      }
      if (!data.audioBase64) {
        throw new Error("Server tidak mengembalikan audio WAV.");
      }

      const prev = clipsByLineId.get(line.id);
      if (prev?.url) URL.revokeObjectURL(prev.url);

      const url = base64ToWavUrl(data.audioBase64, data.mimeType || "audio/wav");
      const entry = { url, sig: lineSignature(line), voiceName: data.voiceName || line.voiceName };
      clipsByLineId.set(line.id, entry);
      return entry;
    } finally {
      pendingLineIds.delete(line.id);
      notify();
    }
  }

  async function playClipUrl(url, lineId, offsetSec = 0) {
    stopAudio();
    const audio = new Audio(url);
    currentAudio = audio;
    playingLineId = lineId;
    audio.addEventListener("ended", () => {
      if (currentAudio === audio) {
        currentAudio = null;
        playingLineId = null;
        notify();
      }
    });
    if (offsetSec > 0.08) {
      audio.addEventListener(
        "loadedmetadata",
        () => {
          if (Number.isFinite(audio.duration) && offsetSec < audio.duration - 0.15) {
            audio.currentTime = offsetSec;
          }
        },
        { once: true },
      );
    }
    notify();
    try {
      await audio.play();
    } catch {
      // Browser autoplay policy may block before a user gesture; leave clip ready without crashing.
      if (currentAudio === audio) {
        currentAudio = null;
        playingLineId = null;
        notify();
      }
    }
  }

  async function previewLine(line) {
    const clip = await generateLine(line);
    await playClipUrl(clip.url, line.id, 0);
  }

  async function generateAll(lines, onProgress) {
    let completed = 0;
    const total = lines.length;
    for (const line of lines) {
      if (typeof onProgress === "function") onProgress(completed, total, line);
      await generateLine(line);
      completed++;
      if (typeof onProgress === "function") onProgress(completed, total, line);
    }
  }

  function syncToTime(t, lines, isPlaying) {
    if (!isPlaying || !audioEnabled || !Array.isArray(lines) || lines.length === 0) {
      if (!isPlaying && currentAudio) stopAudio();
      return;
    }

    // Detect timeline loop wrap or manual backward seek
    if (lastSyncT >= 0 && t < lastSyncT - 0.5) {
      triggeredInPass.clear();
      stopAudio();
    }
    lastSyncT = t;

    for (const line of lines) {
      const clip = getClip(line);
      if (!clip) continue;
      if (t >= line.start && t <= line.start + 0.45 && !triggeredInPass.has(line.id)) {
        triggeredInPass.add(line.id);
        void playClipUrl(clip.url, line.id, Math.max(0, t - line.start));
        break;
      }
    }
  }

  function countReady(lines) {
    return (lines || []).filter((line) => Boolean(getClip(line))).length;
  }

  function dispose() {
    stopAudio();
    for (const entry of clipsByLineId.values()) {
      if (entry.url) URL.revokeObjectURL(entry.url);
    }
    clipsByLineId.clear();
    triggeredInPass.clear();
  }

  return {
    getClip,
    isPending,
    getPlayingLineId,
    isAudioEnabled,
    setAudioEnabled,
    stopAudio,
    resetPass,
    generateLine,
    generateAll,
    previewLine,
    syncToTime,
    countReady,
    dispose,
  };
}
