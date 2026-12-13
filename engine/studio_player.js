/**
 * Modular Studio Player UI controller shared by root `index.html` and `studio/index.html`.
 * Handles scene manifest loading, FPS-paced playback, scrubbing, keyboard shortcuts,
 * responsive stage aspect ratio, HUD updates, live subtitles, Transcript & Gemini TTS drawer,
 * and Contact Sheet QA generation.
 */
import { PuppetStageRenderer } from "./renderer.js";
import {
  TTS_VOICES,
  exportTranscriptSrt,
  exportTranscriptTxt,
  formatTimecode,
  getActiveTranscriptLine,
  getSceneTranscript,
} from "./transcript.js";
import { createTtsController } from "./tts_client.js";
import { exportCanvasToVideo } from "./video_export.js";

const VIEW_LABELS = {
  right: "3/4 Kanan",
  left: "3/4 Kiri",
  front: "Depan",
  back: "Belakang",
};

function triggerTextDownload(filename, content, mimeType = "text/plain;charset=utf-8") {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function mountStudioPlayer({ baseUrl = ".", defaultFallbackScene = "scenes/shot02_run_zoom.json" } = {}) {
  const params = new URLSearchParams(window.location.search);
  const isHeadless = params.get("headless") === "1";
  if (isHeadless) document.body.classList.add("headless");

  const canvas = document.getElementById("stage");
  const studio = new PuppetStageRenderer(canvas, baseUrl, { preview: !isHeadless });

  const stageWrap = document.getElementById("stage-wrap");
  const sceneSelect = document.getElementById("scene-select");
  const btnPlay = document.getElementById("btn-play");
  const btnSceneAudio = document.getElementById("btn-scene-audio");
  const btnPrev = document.getElementById("btn-prev");
  const btnNext = document.getElementById("btn-next");
  const btnCs = document.getElementById("btn-cs");
  const btnExportMp4 = document.getElementById("btn-export-mp4");
  const scrubber = document.getElementById("scrubber");
  const readout = document.getElementById("time-readout");
  const hudView = document.getElementById("hud-view");
  const hudExpr = document.getElementById("hud-expr");
  const hudScale = document.getElementById("hud-scale");
  const hudZoom = document.getElementById("hud-zoom");
  const csModal = document.getElementById("cs-modal");
  const csImg = document.getElementById("cs-img");
  const csDownload = document.getElementById("cs-download");
  const csClose = document.getElementById("cs-close");
  const errorBanner = document.getElementById("error-banner");
  const loadingOverlay = document.getElementById("loading-overlay");
  const loadingText = document.getElementById("loading-text");

  // Optional Transcript & TTS UI elements (present in root index.html)
  const btnTranscript = document.getElementById("btn-transcript");
  const btnTranscriptClose = document.getElementById("btn-transcript-close");
  const transcriptDrawer = document.getElementById("transcript-drawer");
  const transcriptList = document.getElementById("transcript-list");
  const btnTtsAll = document.getElementById("btn-tts-all");
  const btnDlTxt = document.getElementById("btn-dl-txt");
  const btnDlSrt = document.getElementById("btn-dl-srt");
  const ttsReadyCount = document.getElementById("tts-ready-count");
  const ttsStatus = document.getElementById("tts-status");
  const subtitleBar = document.getElementById("subtitle-bar");
  const subtitleSpeaker = document.getElementById("subtitle-speaker");
  const subtitleText = document.getElementById("subtitle-text");
  const btnAudio = document.getElementById("btn-audio");
  const btnCc = document.getElementById("btn-cc");

  let curMeta = null;
  let curLines = [];
  let activeLineId = null;
  let subtitlesEnabled = true;
  let batchBusy = false;
  let playing = !isHeadless;
  let curFrame = 1;
  let fracFrame = 1;
  let lastTs = performance.now();
  let sceneAudio = null;
  let sceneAudioEnabled = false;

  const tts = createTtsController({
    onStateChange: () => {
      syncTranscriptCardStates();
      syncAudioButton();
    },
  });


  function setLoading(isLoading, message = "Memuat adegan dan aset karakter…") {
    if (loadingOverlay) loadingOverlay.classList.toggle("visible", isLoading);
    if (loadingText) loadingText.textContent = message;
    if (btnPlay) {
      btnPlay.disabled = isLoading;
      btnPlay.textContent = isLoading ? "Memuat…" : (playing ? "Pause" : "Play");
    }
    if (sceneSelect) sceneSelect.disabled = isLoading;
    document.body.dataset.loading = isLoading ? "1" : "0";
  }

  function setTtsStatus(message, isError = false) {
    if (!ttsStatus) return;
    if (!message) {
      ttsStatus.classList.remove("visible", "error");
      ttsStatus.textContent = "";
      return;
    }
    ttsStatus.textContent = message;
    ttsStatus.classList.add("visible");
    ttsStatus.classList.toggle("error", isError);
  }

  function syncAudioButton() {
    if (!btnAudio) return;
    const enabled = tts.isAudioEnabled();
    btnAudio.textContent = enabled ? "Suara: Aktif" : "Suara: Mati";
    btnAudio.classList.toggle("active", enabled);
  }

  function syncSceneAudioButton() {
    if (!btnSceneAudio) return;
    btnSceneAudio.hidden = !sceneAudio;
    btnSceneAudio.textContent = sceneAudioEnabled ? "Matikan suara adegan" : "Putar dengan suara";
    btnSceneAudio.setAttribute("aria-pressed", String(sceneAudioEnabled));
  }

  async function playSceneAudio(t) {
    if (!sceneAudioEnabled || !sceneAudio) return;
    const audio = sceneAudio;
    audio.currentTime = t;
    try {
      await audio.play();
    } catch {
      if (audio !== sceneAudio || !playing) return;
      sceneAudioEnabled = false;
      syncSceneAudioButton();
    }
  }

  function setDrawerOpen(open) {
    if (!transcriptDrawer) return;
    transcriptDrawer.classList.toggle("open", open);
    if (btnTranscript) btnTranscript.classList.toggle("active", open);
  }

  function updateSubtitle(t) {
    const active = getActiveTranscriptLine(curLines, t);
    const nextId = active ? active.id : null;
    if (nextId !== activeLineId) {
      activeLineId = nextId;
      if (transcriptList) {
        for (const card of transcriptList.querySelectorAll(".cue-card")) {
          const isMatch = card.dataset.lineId === nextId;
          card.classList.toggle("active", isMatch);
        }
      }
    }
    if (!subtitleBar || !subtitleSpeaker || !subtitleText) return;
    if (!subtitlesEnabled || !active) {
      subtitleBar.classList.add("hidden");
      return;
    }
    subtitleSpeaker.textContent = `${active.speaker}:`;
    subtitleSpeaker.style.color = active.color;
    subtitleText.textContent = active.text;
    subtitleBar.classList.remove("hidden");
  }

  function syncTranscriptCardStates() {
    if (ttsReadyCount) {
      const ready = tts.countReady(curLines);
      ttsReadyCount.textContent = `${ready}/${curLines.length} siap`;
    }
    if (!transcriptList) return;
    const playingId = tts.getPlayingLineId();
    for (const line of curLines) {
      const card = transcriptList.querySelector(`.cue-card[data-line-id="${line.id}"]`);
      if (!card) continue;
      const playBtn = card.querySelector(".cue-play-btn");
      const dlLink = card.querySelector(".cue-dl-wav");
      const clip = tts.getClip(line);
      const pending = tts.isPending(line.id);

      if (playBtn) {
        playBtn.disabled = pending || batchBusy;
        if (pending) {
          playBtn.textContent = "Membuat...";
        } else if (playingId === line.id) {
          playBtn.textContent = "Stop";
        } else if (clip) {
          playBtn.innerHTML = `<span class="cue-ready-dot"></span> Putar`;
        } else {
          playBtn.textContent = "Buat & Putar";
        }
      }
      if (dlLink) {
        if (clip) {
          dlLink.href = clip.url;
          dlLink.download = `${curMeta?.id || "scene"}_${line.id}_${line.speaker.toLowerCase()}.wav`;
          dlLink.style.display = "inline-flex";
        } else {
          dlLink.style.display = "none";
        }
      }
    }
    if (btnTtsAll) {
      btnTtsAll.disabled = batchBusy || curLines.length === 0;
      if (!batchBusy) {
        const ready = tts.countReady(curLines);
        btnTtsAll.textContent =
          curLines.length > 0 && ready === curLines.length
            ? "Putar Ulang + Suara"
            : "Buat Semua TTS";
      }
    }
  }

  function renderTranscriptDrawer() {
    if (!transcriptList) return;
    transcriptList.innerHTML = "";
    activeLineId = null;

    for (const line of curLines) {
      const card = document.createElement("div");
      card.className = "cue-card";
      card.dataset.lineId = line.id;

      const top = document.createElement("div");
      top.className = "cue-top";

      const spWrap = document.createElement("div");
      spWrap.className = "cue-speaker-wrap";
      const dot = document.createElement("span");
      dot.className = "cue-dot";
      dot.style.background = line.color;
      const spName = document.createElement("span");
      spName.className = "cue-speaker";
      spName.textContent = line.speaker;
      spWrap.append(dot, spName);
      if (line.cutLabel) {
        const cutSpan = document.createElement("span");
        cutSpan.className = "cue-cut";
        cutSpan.textContent = `· ${line.cutLabel}`;
        spWrap.append(cutSpan);
      }

      const timeBtn = document.createElement("button");
      timeBtn.type = "button";
      timeBtn.className = "cue-time";
      timeBtn.title = "Lompat ke timestamp dialog ini";
      timeBtn.textContent = `${formatTimecode(line.start)} – ${formatTimecode(line.end)}`;
      timeBtn.addEventListener("click", () => {
        if (!curMeta) return;
        playing = false;
        btnPlay.textContent = "Play";
        tts.stopAudio();
        tts.resetPass();
        showFrame(Math.round(line.start * curMeta.fps) + 1);
      });

      top.append(spWrap, timeBtn);

      const textarea = document.createElement("textarea");
      textarea.className = "cue-text";
      textarea.rows = 2;
      textarea.value = line.text;
      textarea.setAttribute("aria-label", `Teks dialog ${line.speaker}`);
      textarea.addEventListener("input", () => {
        line.text = textarea.value;
        syncTranscriptCardStates();
        if (curMeta) updateSubtitle((curFrame - 1) / curMeta.fps);
      });

      const footer = document.createElement("div");
      footer.className = "cue-footer";

      const voiceSel = document.createElement("select");
      voiceSel.className = "cue-voice";
      voiceSel.setAttribute("aria-label", `Pilih suara TTS untuk ${line.speaker}`);
      for (const v of TTS_VOICES) {
        const opt = document.createElement("option");
        opt.value = v.id;
        opt.textContent = v.label;
        if (v.id === line.voiceName) opt.selected = true;
        voiceSel.appendChild(opt);
      }
      voiceSel.addEventListener("change", () => {
        line.voiceName = voiceSel.value;
        syncTranscriptCardStates();
      });

      const btns = document.createElement("div");
      btns.className = "cue-btns";

      const playBtn = document.createElement("button");
      playBtn.type = "button";
      playBtn.className = "compact cue-play-btn";
      playBtn.dataset.testid = `tts-play-${line.id}`;
      playBtn.addEventListener("click", async () => {
        if (tts.getPlayingLineId() === line.id) {
          tts.stopAudio();
          return;
        }
        setTtsStatus("");
        try {
          await tts.previewLine(line);
        } catch (err) {
          setTtsStatus(err instanceof Error ? err.message : "Gagal membuat audio TTS.", true);
        }
      });

      const dlLink = document.createElement("a");
      dlLink.className = "btn compact cue-dl-wav";
      dlLink.textContent = "WAV";
      dlLink.title = "Unduh audio WAV";
      dlLink.style.display = "none";

      btns.append(playBtn, dlLink);
      footer.append(voiceSel, btns);
      card.append(top, textarea, footer);
      transcriptList.appendChild(card);
    }

    syncTranscriptCardStates();
  }

  function updateHud(fInt, t) {
    const st = studio.inspectFrameState(t);
    hudView.textContent = VIEW_LABELS[st.view] || st.view;
    hudExpr.textContent = st.expression;
    hudScale.textContent = `${st.scale.toFixed(2)}×`;
    hudZoom.textContent = `${st.zoom.toFixed(2)}×`;
    scrubber.value = String(fInt);
    readout.textContent = `f${String(fInt).padStart(3, "0")}/${curMeta.frameCount} · ${t.toFixed(2)}s`;
    document.body.dataset.scene = curMeta.id;
    document.body.dataset.frame = String(fInt);
    document.body.dataset.state = playing ? "playing" : "paused";
    updateSubtitle(t);
  }

  function showFrame(fInt) {
    if (!curMeta) return;
    curFrame = Math.max(1, Math.min(curMeta.frameCount, Math.round(fInt)));
    fracFrame = curFrame;
    const t = (curFrame - 1) / curMeta.fps;
    if (sceneAudio) {
      if (!playing) sceneAudio.pause();
      sceneAudio.currentTime = t;
    }
    studio.renderFrame(t);
    updateHud(curFrame, t);
  }

  async function activateScene(scenePath) {
    setLoading(true);
    sceneAudio?.pause();
    sceneAudio = null;
    sceneAudioEnabled = false;
    syncSceneAudioButton();
    try {
      if (errorBanner) {
        errorBanner.classList.remove("visible");
        errorBanner.textContent = "";
      }
      tts.stopAudio();
      tts.resetPass();
      setTtsStatus("");
      curMeta = await studio.loadScene(scenePath);
      if (btnSceneAudio && curMeta.audio) {
        sceneAudio = new Audio(`${cleanBase}/${curMeta.audio}`);
        sceneAudio.loop = true;
        sceneAudio.preload = "auto";
        syncSceneAudioButton();
      }
      curLines = getSceneTranscript(curMeta);
      renderTranscriptDrawer();
      if (stageWrap && curMeta.width && curMeta.height) {
        stageWrap.style.setProperty("--stage-ratio", String(curMeta.width / curMeta.height));
      }
      scrubber.max = String(curMeta.frameCount);
      curFrame = 1;
      showFrame(1);
      lastTs = performance.now();
      setLoading(false);
    } catch (err) {
      setLoading(false, "Gagal memuat adegan.");
      if (errorBanner) {
        errorBanner.textContent = err instanceof Error ? err.message : "Gagal memuat adegan.";
        errorBanner.classList.add("visible");
      }
    }
  }

  // Expose headless capture & QA hooks
  window.renderFrame = (t) => studio.renderFrame(t);
  window.getFrameDataUrl = (t) => studio.getFrameDataUrl(t);
  window.buildContactSheet = (frames, cols = 4) => studio.buildContactSheet(frames, cols);
  window.getSceneMeta = () => studio.getSceneMeta();
  window.getActiveTranscript = () => curLines;

  const cleanBase = baseUrl.replace(/\/+$/, "");
  if (!isHeadless) setLoading(true);
  window.studioReady = (async () => {
    const pagePath = window.location.pathname.replace(/\/$/, "");
    let sceneToLoad = pagePath === "/demo-popo" ? "scenes/rig_popo_tidur.json" : params.get("scene");
    if (!isHeadless) {
      try {
        const idxResp = await fetch(`${cleanBase}/scenes/index.json`);
        if (idxResp.ok) {
          const manifest = await idxResp.json();
          if (!sceneToLoad) sceneToLoad = manifest.defaultScene;
          sceneSelect.innerHTML = "";
          for (const item of manifest.scenes || []) {
            const opt = document.createElement("option");
            opt.value = item.path;
            opt.textContent = item.title;
            sceneSelect.appendChild(opt);
          }
          if (sceneToLoad) sceneSelect.value = sceneToLoad;
        }
      } catch {
        /* fallback below */
      }
    }
    await activateScene(sceneToLoad || defaultFallbackScene);
    if (!isHeadless && window.innerWidth >= 1120 && transcriptDrawer) {
      setDrawerOpen(true);
    }
    return studio.getSceneMeta();
  })();

  if (!isHeadless) {
    sceneSelect.addEventListener("change", () => void activateScene(sceneSelect.value));
    btnPlay.addEventListener("click", () => {
      playing = !playing;
      btnPlay.textContent = playing ? "Pause" : "Play";
      document.body.dataset.state = playing ? "playing" : "paused";
      if (!playing) {
        tts.stopAudio();
        sceneAudio?.pause();
      } else {
        tts.resetPass();
        void playSceneAudio((fracFrame - 1) / curMeta.fps);
      }
      lastTs = performance.now();
    });
    btnSceneAudio?.addEventListener("click", () => {
      if (!sceneAudio || !curMeta) return;
      sceneAudioEnabled = !sceneAudioEnabled;
      syncSceneAudioButton();
      if (sceneAudioEnabled) {
        playing = true;
        btnPlay.textContent = "Pause";
        showFrame(1);
        lastTs = performance.now();
        void playSceneAudio(0);
      } else {
        sceneAudio.pause();
      }
    });
    btnPrev.addEventListener("click", () => {
      playing = false;
      btnPlay.textContent = "Play";
      tts.stopAudio();
      tts.resetPass();
      showFrame(curFrame > 1 ? curFrame - 1 : curMeta.frameCount);
    });
    btnNext.addEventListener("click", () => {
      playing = false;
      btnPlay.textContent = "Play";
      tts.stopAudio();
      tts.resetPass();
      showFrame(curFrame < curMeta.frameCount ? curFrame + 1 : 1);
    });
    scrubber.addEventListener("input", () => {
      playing = false;
      btnPlay.textContent = "Play";
      tts.stopAudio();
      tts.resetPass();
      showFrame(Number(scrubber.value));
    });

    if (btnTranscript) {
      btnTranscript.addEventListener("click", () => {
        setDrawerOpen(!transcriptDrawer.classList.contains("open"));
      });
    }
    if (btnTranscriptClose) {
      btnTranscriptClose.addEventListener("click", () => setDrawerOpen(false));
    }
    if (btnAudio) {
      syncAudioButton();
      btnAudio.addEventListener("click", () => {
        tts.setAudioEnabled(!tts.isAudioEnabled());
      });
    }
    if (btnCc) {
      btnCc.addEventListener("click", () => {
        subtitlesEnabled = !subtitlesEnabled;
        btnCc.classList.toggle("active", subtitlesEnabled);
        if (curMeta) updateSubtitle((curFrame - 1) / curMeta.fps);
      });
    }
    if (btnDlTxt) {
      btnDlTxt.addEventListener("click", () => {
        if (!curMeta) return;
        triggerTextDownload(
          `${curMeta.id}_transkrip.txt`,
          exportTranscriptTxt(curMeta.title, curLines),
        );
      });
    }
    if (btnDlSrt) {
      btnDlSrt.addEventListener("click", () => {
        if (!curMeta) return;
        triggerTextDownload(
          `${curMeta.id}_subtitle.srt`,
          exportTranscriptSrt(curLines),
        );
      });
    }
    if (btnTtsAll) {
      btnTtsAll.addEventListener("click", async () => {
        if (!curMeta || curLines.length === 0 || batchBusy) return;
        const alreadyReady = tts.countReady(curLines) === curLines.length;
        if (alreadyReady) {
          tts.setAudioEnabled(true);
          tts.stopAudio();
          tts.resetPass();
          showFrame(1);
          playing = true;
          btnPlay.textContent = "Pause";
          lastTs = performance.now();
          setTtsStatus("Memutar animasi dari awal dengan suara TTS sinkron.");
          return;
        }

        batchBusy = true;
        tts.stopAudio();
        syncTranscriptCardStates();
        try {
          await tts.generateAll(curLines, (done, total, line) => {
            btnTtsAll.textContent = `Membuat ${Math.min(done + 1, total)}/${total}...`;
            setTtsStatus(`Membuat suara Gemini TTS (${done}/${total}) — ${line.speaker}...`);
          });
          tts.setAudioEnabled(true);
          tts.resetPass();
          showFrame(1);
          playing = true;
          btnPlay.textContent = "Pause";
          lastTs = performance.now();
          setTtsStatus(`Semua ${curLines.length} baris TTS siap! Memutar animasi beserta suara.`);
        } catch (err) {
          setTtsStatus(
            err instanceof Error ? err.message : "Gagal membuat semua audio TTS.",
            true,
          );
        } finally {
          batchBusy = false;
          syncTranscriptCardStates();
        }
      });
    }

    window.addEventListener("keydown", (e) => {
      const tag = e.target && e.target.tagName ? e.target.tagName.toUpperCase() : "";
      if (tag === "TEXTAREA" || tag === "INPUT" || tag === "SELECT") return;
      if (e.code === "Space") {
        e.preventDefault();
        btnPlay.click();
      } else if (e.code === "ArrowLeft") {
        btnPrev.click();
      } else if (e.code === "ArrowRight") {
        btnNext.click();
      } else if (e.code === "Escape" && csModal.classList.contains("open")) {
        csModal.classList.remove("open");
      }
    });
    btnCs.addEventListener("click", () => {
      if (!curMeta) return;
      playing = false;
      btnPlay.textContent = "Play";
      tts.stopAudio();
      sceneAudio?.pause();
      const url = studio.buildContactSheet(curMeta.qaFrames);
      csImg.src = url;
      csDownload.href = url;
      csDownload.download = `${curMeta.id}_contact_sheet.png`;
      csModal.classList.add("open");
      showFrame(curFrame);
    });
    csClose.addEventListener("click", () => csModal.classList.remove("open"));
    csModal.addEventListener("click", (e) => {
      if (e.target === csModal) csModal.classList.remove("open");
    });

    if (btnExportMp4) {
      btnExportMp4.addEventListener("click", async () => {
        if (!curMeta) return;
        playing = false;
        btnPlay.textContent = "Play";
        tts.stopAudio();
        const prevFrame = curFrame;
        const prevLabel = btnExportMp4.textContent;
        btnExportMp4.disabled = true;
        btnPlay.disabled = true;
        btnCs.disabled = true;
        errorBanner.classList.remove("visible");
        try {
          const { blob, ext } = await exportCanvasToVideo({
            canvas,
            frameCount: curMeta.frameCount,
            fps: curMeta.fps,
            renderFrameAt: (frame) => showFrame(frame),
            onProgress: (frame, total) => {
              btnExportMp4.textContent = `Export ${frame}/${total}...`;
            },
          });
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = `${curMeta.id}.${ext}`;
          document.body.appendChild(a);
          a.click();
          a.remove();
          setTimeout(() => URL.revokeObjectURL(url), 1000);
        } catch (err) {
          errorBanner.textContent = `Gagal export video: ${err?.message || err}`;
          errorBanner.classList.add("visible");
        } finally {
          btnExportMp4.disabled = false;
          btnPlay.disabled = false;
          btnCs.disabled = false;
          btnExportMp4.textContent = prevLabel;
          showFrame(prevFrame);
        }
      });
    }

    window.studioReady.then(() => {
      function tick(now) {
        if (playing && curMeta) {
          const frameMs = 1000 / curMeta.fps;
          const elapsed = now - lastTs;
          if (elapsed >= frameMs) {
            const dt = Math.min(0.1, elapsed / 1000);
            lastTs = now;
            if (sceneAudioEnabled && !sceneAudio.paused && sceneAudio.readyState >= 2) {
              fracFrame = 1 + (sceneAudio.currentTime % curMeta.durationSec) * curMeta.fps;
            } else {
              fracFrame = 1 + ((fracFrame - 1 + dt * curMeta.fps) % curMeta.frameCount);
            }
            const t = (fracFrame - 1) / curMeta.fps;
            const fInt = Math.max(1, Math.min(curMeta.frameCount, Math.floor(fracFrame)));
            curFrame = fInt;
            studio.renderFrame(t);
            updateHud(fInt, t);
            tts.syncToTime(t, curLines, playing);
          }
        } else {
          lastTs = now;
        }
        requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    });
  }

  return studio;
}
