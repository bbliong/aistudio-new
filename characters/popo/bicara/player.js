import { createThree2DStage } from "../../../engine/three_2d_stage.js";
import { VISEMES, MOUTH_MOODS, speechAt } from "../../../engine/halo_mouth.js";
import { analyzePcmLipSync } from "../../../engine/lipsync.js";
import { POPO_EMOTIONS, speechAccents } from "../../../engine/popo_expression.js";
import cues from "./ekspresi.json";

const $ = id => document.getElementById(id);
const audio = $("audio");
const names = {47:"Menunjuk",44:"Mengusap tangan",12:"Menari",25:"Melirik",6:"Bergoyang",
  46:"Menunduk",43:"Menjelaskan",49:"Presentasi"};
let stage, meta, segment, track, audioName, viseme = "clip", mood = "", seconds = 0;
let playing = false, clock = 0, frameId, revision = 0;
let emotion = "auto";
const usingSound = () => viseme === "audio" && !!track;
const span = () => (segment.end - segment.start + 1) / meta.fps;
const duration = () => usingSound() ? track.duration : span();
function status(text, error=false) {
  $("status").textContent = text;
  $("status").classList.toggle("error", error);
}
function draw() {
  const t = Math.min(seconds, Math.max(0, duration() - .0001));
  const local = Math.min(t % span(), span() - 1 / meta.fps);
  const f = segment.start - 1 + local * meta.fps;
  const gain = +$("intensity").value/100;
  const sample = usingSound() && track.demo;
  const sequence = emotion === "auto"
    ? (sample ? cues.contoh : cues[segment.id]) : [[0,emotion]];
  const cueTime = emotion === "auto" && !sample ? local : t;
  const acting = $("coordinated").checked && gain ? {
    cues: sequence, intensity:gain, accents:usingSound() ? track.accents : [],
    cueTime,
  } : null;
  $("emotionName").textContent = acting ? POPO_EMOTIONS[sequence.findLast(([start])=>start<=cueTime)[1]] : "Gerakan dasar";
  $("emotionName").title = acting ? "Emosi aktif" : "Koordinasi tambahan tidak aktif";
  stage.setTime(f / meta.fps, {viseme, mood, seconds, intensity:gain, acting,
    audio: usingSound() ? speechAt(track, seconds) : null});
  $("amount").value = $("intensity").value + "%";
  $("seek").max = duration();
  $("seek").value = seconds;
  $("time").value = seconds.toFixed(2) + " / " + duration().toFixed(2) + " dtk";
}
function pause() {
  playing = false;
  cancelAnimationFrame(frameId);
  audio.pause();
  $("play").textContent = "Putar";
}
function tick() {
  if (!playing) return;
  seconds = usingSound() ? audio.currentTime : (performance.now()-clock)/1000;
  if (seconds >= duration() || (usingSound() && audio.ended)) {
    if (!$("loop").checked) {
      pause();
      seconds = duration();
      draw();
      return;
    }
    seconds = 0;
    play();
    return;
  }
  draw();
  frameId = requestAnimationFrame(tick);
}
function play() {
  cancelAnimationFrame(frameId);
  if (seconds >= duration()) seconds = 0;
  playing = true;
  clock = performance.now()-seconds*1000;
  if (usingSound()) {
    audio.currentTime = seconds;
    audio.play().catch(e=>{
      if (e.name !== "AbortError") {pause(); status("Tekan Putar untuk memulai audio.",true)}
    });
  }
  $("play").textContent = "Jeda";
  frameId = requestAnimationFrame(tick);
}
function buttons(parent, entries, kind) {
  for (const [id, label] of Object.entries(entries)) {
    const button = document.createElement("button");
    button.textContent = label;
    button.dataset[kind] = id;
    button.onclick = () => {
      if (kind === "viseme") {
        if (usingSound() || id === "audio") {pause(); seconds=0}
        viseme = id;
      } else if (kind === "emotion") {
        emotion = id;
        $("coordinated").checked = true;
        mood = "";
      } else mood = id;
      update();
    };
    $(parent).append(button);
  }
}
function update() {
  for (const b of document.querySelectorAll("[data-emotion]")) {
    b.setAttribute("aria-pressed", String($("coordinated").checked && b.dataset.emotion === emotion));
  }
  for (const b of document.querySelectorAll("[data-viseme]")) {
    b.setAttribute("aria-pressed", String(b.dataset.viseme === viseme));
    if (b.dataset.viseme === "audio") b.disabled = !track;
  }
  for (const b of document.querySelectorAll("[data-mood]")) {
    b.setAttribute("aria-pressed", String(b.dataset.mood === mood));
  }
  status(usingSound() ? audioName + " · perkiraan dari suara" : "Matikan Koordinasi untuk membandingkan pose pada waktu yang sama.");
  draw();
}
async function loadVoice(file) {
  pause();
  const task = ++revision;
  status("Menganalisis audio…");
  try {
    const source = file ?? await (await fetch(globalThis.popoSample || "./contoh.wav")).blob();
    const context = new OfflineAudioContext(1,1,16000);
    const decoded = await context.decodeAudioData(await source.arrayBuffer());
    if (task !== revision) return;
    const mono = new Float32Array(decoded.length);
    for (let i=0; i<decoded.numberOfChannels; i++) {
      const channel = decoded.getChannelData(i);
      for (let n=0;n<mono.length;n++) mono[n]+=channel[n]/decoded.numberOfChannels;
    }
    const next = analyzePcmLipSync(mono,{sampleRate:decoded.sampleRate,fps:meta.fps});
    pause();
    if (audio.src) URL.revokeObjectURL(audio.src);
    audio.src = URL.createObjectURL(source);
    track = {...next,duration:decoded.duration,demo:!file,accents:speechAccents(next)};
    audioName = file?.name || "Contoh suara sintetis · Zira";
    viseme = "audio";
    seconds = 0;
    update();
    play();
  } catch {
    status("Audio tidak bisa dibaca. Coba format WAV atau MP3.",true);
  }
}
function framing() {
  const near = $("view").value === "near";
  stage.setTransform(near ? {scale:1.57,posY:-1.92} : {scale:1,posY:0});
  stage.setOutlineWidth(near ? 3.2 : 2.3);
}
async function init() {
  stage = createThree2DStage($("stage"));
  stage.setPlaying(false);
  meta = await stage.loadCharacter(globalThis.popoData || "./popo_bicara.json");
  for (const s of meta.studies) $("clip").add(new Option(String(s.id).padStart(2,"0")+" · "+names[s.id],s.id));
  $("clip").value = "43";
  segment = meta.studies.find(s=>s.id===43);
  buttons("emotions",{auto:"Otomatis", ...POPO_EMOTIONS},"emotion");
  $("coordinated").onchange=update;
  buttons("source",{clip:"Gerakan asli",rest:"Tertutup",audio:"Ikuti audio"},"viseme");
  const labels = VISEMES.map(v=>[v,v.length>1 ? [...v].join("/") : v]);
  buttons("vowels",Object.fromEntries(labels.slice(0,5)),"viseme");
  buttons("consonants",Object.fromEntries(labels.slice(5)),"viseme");
  buttons("moods",{"":"Ikuti emosi",...MOUTH_MOODS},"mood");
  $("clip").onchange=()=>{
    pause(); segment=meta.studies.find(s=>s.id===+$("clip").value); seconds=0; draw();
  };
  $("view").onchange=framing;
  $("yaw").onchange=()=>stage.setOrbitYaw(+$("yaw").value);
  $("intensity").oninput=draw;
  $("play").onclick=()=>playing ? pause() : play();
  $("seek").oninput=()=>{pause(); seconds=+$("seek").value; if(usingSound()) audio.currentTime=seconds; draw()};
  $("upload").onclick=()=>$("audioFile").click();
  $("audioFile").onchange=e=>{if(e.target.files[0])loadVoice(e.target.files[0]);e.target.value=""};
  $("demo").onclick=()=>loadVoice(null);
  window.addEventListener("resize",()=>stage.resize());
  $("controls").disabled=$("play").disabled=$("seek").disabled=false;
  framing();
  update();
}
init().catch(error=>{status("Gagal membuka pratinjau. Periksa dukungan WebGL 2 dan berkas model.",true);console.error(error)});
