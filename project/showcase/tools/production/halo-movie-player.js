import {bindEyes} from "./gendong-gaze.js";
import {createLens} from "./gendong-lens.js";
import {buildFull3DHaloHouse, buildFull3DTownWorld, TOWN3D_LANDMARKS, TOWN3D_STORYBOOK_HOUSE_SPOTS, TOWN3D_FORTRESS_SPOT} from "./world-generator-core.js";
import * as T from "three";
import {GLTFLoader} from "three/examples/jsm/loaders/GLTFLoader.js";
import {loadActor} from "../../engine/production/actor.js";
import {measure} from "./gendong-bayi-pose-bluey.js";
import {createBlueyGendongLights, gendongBayiStageBluey} from "./gendong-bayi-stage-bluey.js";

const $ = (s) => document.querySelector(s);
const canvas = $("canvas");
const ctx = canvas.getContext("2d");
const slider = $("#time");
const play = $("#play");
const clock = (t) => Math.floor(t / 60) + ":" + String(Math.floor(t % 60)).padStart(2, "0");
const clamp = T.MathUtils.clamp;

function easeInOutCubic(t) {
  const u = clamp(t, 0, 1);
  return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
}

function cameraAt(cam, sceneData, t) {
  const shots = sceneData.camera;
  const shot = shots.find((s) => t >= s[0] && t < s[1]) ?? shots.at(-1);
  const [a, b, p0, p1, l0, l1, opts = {}] = shot;
  const start = opts.holdUntil ?? a;
  const raw = b > start ? clamp((t - start) / (b - start), 0, 1) : 0;
  const u = opts.ease === "linear" ? raw : easeInOutCubic(raw);

  cam.position.set(
    T.MathUtils.lerp(p0[0], p1[0], u),
    T.MathUtils.lerp(p0[1], p1[1], u),
    T.MathUtils.lerp(p0[2], p1[2], u),
  );
  const fov = opts.fov ? T.MathUtils.lerp(opts.fov[0], opts.fov[1], u) : 39;
  if (cam.fov !== fov) {
    cam.fov = fov;
    cam.updateProjectionMatrix();
  }
  const mark = new T.Vector3(
    T.MathUtils.lerp(l0[0], l1[0], u),
    T.MathUtils.lerp(l0[1], l1[1], u),
    T.MathUtils.lerp(l0[2], l1[2], u),
  );
  if(opts.follow)mark.lerp(opts.follow,.63);
  cam.lookAt(mark);
  if(opts.bank)cam.rotateZ(opts.bank*Math.sin(Math.PI*raw));
  cam.name = opts.name;
  cam.userData.aimDistance = cam.position.distanceTo(mark);
}

function drawBlueySubtitlePill(c, width, height, speakerName, text, color = "#ffe082") {
  const sc = height / 720;
  const fontSize = Math.round(24 * sc);
  const badgeFontSize = Math.round(14 * sc);
  const padX = Math.round(24 * sc);
  const padY = Math.round(12 * sc);
  const maxBoxW = Math.round(width * 0.84);

  c.save();
  c.font = `700 ${fontSize}px "Segoe UI", system-ui, -apple-system, sans-serif`;
  const words = text.trim().split(/\s+/);
  const lines = [];
  let cur = "";
  for (const w of words) {
    const cand = cur ? cur + " " + w : w;
    if (c.measureText(cand).width <= maxBoxW - padX * 2) cur = cand;
    else {
      if (cur) lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);

  const lineH = Math.round(fontSize * 1.25);
  const maxLineW = lines.reduce((m, l) => Math.max(m, c.measureText(l).width), 0);
  const boxW = Math.min(maxBoxW, Math.max(240 * sc, maxLineW + padX * 2));
  const badgeH = speakerName ? Math.round(badgeFontSize + 7 * sc) : 0;
  const boxH = lines.length * lineH + padY * 2 + badgeH;
  const boxX = (width - boxW) * 0.5;
  const boxY = height - boxH - Math.round(height * 0.042);
  const radius = Math.round(18 * sc);

  c.fillStyle = "rgba(43, 32, 28, 0.88)";
  c.strokeStyle = "rgba(255, 226, 152, 0.62)";
  c.lineWidth = Math.max(2, 2 * sc);
  c.beginPath();
  c.roundRect(boxX, boxY, boxW, boxH, radius);
  c.fill();
  c.stroke();

  let cursorY = boxY + padY;
  c.textAlign = "center";
  c.textBaseline = "top";
  if (speakerName) {
    c.font = `800 ${badgeFontSize}px "Segoe UI", system-ui, sans-serif`;
    c.fillStyle = color;
    c.fillText(speakerName.toUpperCase(), width * 0.5, cursorY);
    cursorY += badgeH;
  }
  c.font = `700 ${fontSize}px "Segoe UI", system-ui, sans-serif`;
  c.fillStyle = "#fff9ef";
  for (const line of lines) {
    c.fillText(line, width * 0.5, cursorY, boxW - padX * 2);
    cursorY += lineH;
  }
  c.restore();
}


export async function mountHaloMovie(script, {direct, speakers, soundtrack, renderKey, readyKey, props}) {
  // Every Rumah Halo opening uses the original r244 camera path, even after edits.
  if (script.opening === "rumah-halo-r244") {
    const source = await (await fetch("./gendong-bayi-bluey.json",{cache:"no-cache"})).json();
    const first = script.panels[0];
    const shot = source.camera[0];
    if (first.start !== shot[0] || first.end !== shot[1] || first.env !== "exterior" ||
        script.camera[1][0] !== shot[1] || script.world.house !== source.world.house) {
      throw Error("Pembuka harus dimulai di Rumah Halo dan berakhir pada detik " + shot[1]);
    }
    script.camera[0] = shot;
  }
  const params = new URLSearchParams(location.search);
  const steppedSel = $("#stepped");
  const wantStepped = params.get("stepped");
  steppedSel.value = ["characters", "full", "off"].includes(wantStepped) ? wantStepped : "off";
  const steppedRate = script.steppedRate || 12;

  const renderer = new T.WebGLRenderer({antialias: true, preserveDrawingBuffer: true});
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.NoToneMapping;
  renderer.setSize(canvas.width, canvas.height, false);

  const lens = createLens(canvas.width,canvas.height);
  const scene = new T.Scene();
  const cam = new T.PerspectiveCamera(39, canvas.width / canvas.height, 0.05, 140);
  createBlueyGendongLights(scene);
  const home = TOWN3D_LANDMARKS.find(l => l.id === script.world.house);
  const town = buildFull3DTownWorld(0,4);
  const room = buildFull3DHaloHouse(0,4);
  room.setCutawayView("interior");
  // Upstairs flooring and the downstairs ceiling share the exact same plane.
  // Keep only the ceiling in this ground-floor set, including orbit views.
  for (const name of ["halo_house_floor2", "halo_house_roof_and_f2_ceiling"]) {
    const upstairs = room.group.getObjectByName(name);
    if (upstairs) upstairs.visible = false;
  }
  for (const set of [town,room]) {
    set.setVisualStyle("bluey");
    set.updateTimeOfDay("morning");
  }
  for (const name of ["town3d_animal_citizens","town3d_moving_traffic"]) {
    const layer = town.group.getObjectByName(name);
    if (layer) layer.visible = false;
  }
  town.group.position.set(-home.x,0,-home.z);
  const scenery = new GLTFLoader();
  const neighbor = TOWN3D_STORYBOOK_HOUSE_SPOTS.find(h => h.id === "house_daun_nara");
  await Promise.all([neighbor,TOWN3D_FORTRESS_SPOT].map(async spot => {
    try {
      const url = spot === neighbor ? "/project/world-generator/public" + spot.assetUrl
        : "/project/world-generator/studio-assets/gdrive/warcraft_mountain_fortress.glb";
      const {scene:model} = await scenery.loadAsync(url);
      if (spot === neighbor) town.mountStorybookHouseModel(spot.id,model);
      else town.mountMountainFortressModel(model);
    } catch (error) { console.warn("Dekorasi kota",spot.id,error); }
  }));
  // Select nearby house detail at the shooting location, keeping the player shadow underground.
  town.setPlayerShadowPos(home.x,home.entranceZ,0,-10);
  town.group.traverse(o => { if (o.geometry?.type === "RingGeometry") o.visible = false; });
  // Aim diagonally into the northwest corner of the connected kitchen.
  room.group.rotation.y = -.62;
  room.group.position.copy(new T.Vector3(10.65,0,.5).applyQuaternion(room.group.quaternion));
  // Keep the morning set lighter and less saturated than the cast.
  const graded = new Set();
  room.group.traverse(o => {
    o.castShadow = false;
    const mat = o.material;
    if (o.geometry?.type === "PlaneGeometry" && mat?.isMeshBasicMaterial && mat.transparent && mat.map && mat.opacity === .28) {
      o.material = mat.clone();
      o.material.map = null;
      o.material.color.setHex(0xc2f6e6);
      o.material.opacity = .84;
    }
    if (!mat?.uniforms?.uBaseColor || graded.has(mat)) return;
    graded.add(mat);
    mat.fragmentShader = mat.fragmentShader.replace("#include <colorspace_fragment>", `
      #include <colorspace_fragment>
      gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(1.,.97,.85), .29);
    `);
  });
  const updateStage = gendongBayiStageBluey(scene, room.group, town.group, props);

  const castGroup = new T.Group();
  castGroup.name = "HaloCast";
  scene.add(castGroup);

  const chapters = script.panels.map((panel) => {
    const b = document.createElement("button");
    b.textContent = panel.label;
    b.onclick = () => {
      pause();
      show(panel.start + 0.05);
      resume();
    };
    $("nav").append(b);
    return b;
  });

  // Load all 3 Bluey actors in parallel
  const loader = new GLTFLoader();
  const entries = Object.entries(script.cast);
  const castActors = {};
  await Promise.all(
    entries.map(async ([role, info]) => {
      const profile = await fetch(info.profile, {cache: "no-store"}).then((r) => {
        if (!r.ok) throw new Error(`Gagal memuat profil ${role}: ${info.profile}`);
        return r.json();
      });
      if (info.rig && (profile.characterId !== role+"_bluey" || profile.revision !== info.rig))
        throw Error("Profil pemeran tidak sesuai untuk "+role+" / "+info.rig);
      const pack = await loadActor(loader, profile, {
        clipIndex: {characterId: profile.characterId, revision: profile.revision, clips: []},
        includeUnreviewed: true,
      });
      const actor = pack.create();
      const eyeMeshes = [];
      actor.scene.traverse((o) => {
        if (!o.isMesh) return;
        o.castShadow = true;
        o.receiveShadow = false;
        const shade = (m) => {
          // Bobol's two outline shells were exported double-sided and white.
          if (profile.characterId === "bobol_bluey" && /^Material\.00[56]$/.test(m.name))
            return new T.MeshBasicMaterial({color:0x332527,side:T.FrontSide});
          if (m.side === T.BackSide || /outline|garis/i.test(m.name)) return m;
          return new T.MeshStandardMaterial({
            name:m.name, color:m.color, map:m.map, side:m.side, roughness:.84,
            transparent:m.transparent, opacity:m.opacity, alphaTest:m.alphaTest,
            emissive:m.color, emissiveMap:m.map, emissiveIntensity:.135,
            vertexColors:m.vertexColors
          });
        };
        o.material = Array.isArray(o.material) ? o.material.map(shade) : shade(o.material);
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        for (const m of mats) {
          if (m?.map && /eye/i.test(m.name || o.name)) {
            // Both eye materials use the same oval UV island. Keep the
            // original sclera and pupil, add a soft window reflection inside it.
            m.onBeforeCompile = shader => {
              shader.fragmentShader = shader.fragmentShader.replace("#include <map_fragment>", `
                #include <map_fragment>
                vec2 pupil = (vMapUv - vec2(.546,.477)) / vec2(.039,.066);
                float iris = 1. - smoothstep(.82,1.,length(pupil));
                float glint = 1. - smoothstep(.16,.27,length((pupil+vec2(.27,.37))*vec2(1.,1.55)));
                float bounce = 1. - smoothstep(.06,.14,length((pupil-vec2(.29,.35))*vec2(1.,1.55)));
                diffuseColor.rgb += iris*(vec3(.019,.012,.01)+vec3(.82,.93,1.)*(glint+.54*bounce));
              `);
            };
            m.map = m.map.clone();
            m.emissiveMap = m.map;
            eyeMeshes.push({mesh:o,map:m.map});
            m.map.wrapS = T.ClampToEdgeWrapping;
            m.map.wrapT = T.ClampToEdgeWrapping;
          }
        }
      });
      actor.scene.updateMatrixWorld(true);
      const rest = measure(actor.joints);
      const eyes = bindEyes(actor, eyeMeshes, script, role);
      const holder = new T.Group();
      holder.name = `CastHolder_${role}`;
      holder.scale.setScalar(info.scale);
      holder.position.set(info.x, info.y ?? (role === "bambang" ? .19 : .38), info.z);
      holder.add(actor.scene);
      castGroup.add(holder);
      actor.scene.updateMatrixWorld(true);

      castActors[role] = {actor, holder, profile, rest, info, eyes};
    }),
  );

  const perform = direct({scene, castActors, script, updateStage});
  // Interactive free-orbit camera (drag to rotate 360°, wheel to zoom, double-click/button to reset)
  const resetCamBtn = $("#resetCam");
  const orbit = {active: false, yaw: 0, pitch: 0.10, dist: 5.2, target: new T.Vector3(-0.18, 1.55, -0.32)};
  function activateOrbitFromCamera() {
    if (orbit.active) return;
    orbit.target.set(-.18,1.55,-.32);
    const offset = cam.position.clone().sub(orbit.target);
    orbit.dist = clamp(offset.length(), 1.8, 14.0);
    orbit.yaw = Math.atan2(offset.x, offset.z);
    orbit.pitch = clamp(Math.asin(clamp(offset.y / Math.max(orbit.dist, 0.001), -0.95, 0.95)), -0.45, 1.25);
    orbit.active = true;
    if (resetCamBtn) resetCamBtn.hidden = false;
  }
  function applyOrbitCamera() {
    const cosP = Math.cos(orbit.pitch);
    cam.position.set(
      orbit.target.x + orbit.dist * Math.sin(orbit.yaw) * cosP,
      orbit.target.y + orbit.dist * Math.sin(orbit.pitch),
      orbit.target.z + orbit.dist * Math.cos(orbit.yaw) * cosP,
    );
    cam.fov = 39;
    cam.updateProjectionMatrix();
    cam.lookAt(orbit.target);
  }
  function resetOrbitCamera() {
    orbit.active = false;
    if (resetCamBtn) resetCamBtn.hidden = true;
    show(currentTime);
  }
  if (resetCamBtn) resetCamBtn.onclick = resetOrbitCamera;
  let dragging = false;
  let lastX = 0;
  let lastY = 0;
  canvas.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    dragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
    canvas.classList.add("dragging");
    canvas.setPointerCapture?.(e.pointerId);
    if (currentTime < 5) return;
    activateOrbitFromCamera();
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    orbit.yaw -= dx * 0.008;
    orbit.pitch = clamp(orbit.pitch + dy * 0.006, -0.45, 1.25);
    if (!playing) show(currentTime);
  });
  const endDrag = () => {
    dragging = false;
    canvas.classList.remove("dragging");
  };
  canvas.addEventListener("pointerup", endDrag);
  canvas.addEventListener("pointercancel", endDrag);
  canvas.addEventListener("wheel", (e) => {
    e.preventDefault();
    if (currentTime < 5) return;
    activateOrbitFromCamera();
    orbit.dist = clamp(orbit.dist * (e.deltaY > 0 ? 1.09 : 0.91), 1.8, 4.85);
    if (!playing) show(currentTime);
  }, {passive: false});
  canvas.addEventListener("dblclick", resetOrbitCamera);

  let currentTime = 0;
  function show(rawT) {
    const t = clamp(Number.isFinite(rawT) ? rawT : 0, 0, script.duration);
    currentTime = t;
    const mode = steppedSel.value;
    const stepped = Math.floor(t * steppedRate + 1e-6) / steppedRate;
    let tCam = mode === "full" ? stepped : t;
    let tActor = mode === "off" ? t : stepped;

    const panel = script.panels.find((p) => p.start <= tCam && tCam < p.end) ?? script.panels.at(-1);
    const isExt = panel.env === "exterior";
    castGroup.visible = !isExt;

    if (panel.freeze && t >= panel.freeze[0] && t < panel.freeze[1]) {
      tCam = tActor = panel.freeze[0];
    }
    const focus = perform(tCam, tActor, panel, isExt);
    if (orbit.active && !isExt) applyOrbitCamera();
    else cameraAt(cam, script, tCam);

    if (isExt || orbit.active) renderer.render(scene,cam);
    else lens(renderer,scene,cam,tCam,focus);
    ctx.drawImage(renderer.domElement, 0, 0, canvas.width, canvas.height);

    const line = script.transcript.findLast((l) => l.start <= tCam && tCam < l.end);
    if (line && params.get("subtitles") !== "0") {
      const meta = speakers[line.speaker] ?? {label: line.speaker, color: "#ffe082"};
      drawBlueySubtitlePill(ctx, canvas.width, canvas.height, meta.label, line.text, meta.color);
    }

    slider.value = t;
    $("output").textContent = clock(t) + " / " + clock(script.duration);
    chapters.forEach((b, i) => b.setAttribute("aria-pressed", String(panel === script.panels[i])));
    $("#result").textContent = `${panel.desc} · Drag untuk putar kamera 360°, scroll untuk zoom.`;

  }

  const music = new Audio(soundtrack);
  const sound = $("#sound");
  sound.onclick = () => {
    music.muted = !music.muted;
    sound.textContent = music.muted ? "Audio mati" : "Audio aktif";
    sound.setAttribute("aria-pressed", String(!music.muted));
  };
  let playing = false;
  let raf = 0;
  let origin = 0;
  function pause() {
    music.pause();
    playing = false;
    cancelAnimationFrame(raf);
    play.textContent = "Putar";
  }
  function tick(now) {
    const t = clamp((now - origin) / 1000, 0, script.duration);
    if (!music.paused && Math.abs(music.currentTime-t) > .15) music.currentTime = t;
    show(t);
    if (t >= script.duration) pause();
    else raf = requestAnimationFrame(tick);
  }
  function resume() {
    music.currentTime = +slider.value >= script.duration ? 0 : +slider.value;
    music.play().catch(() => { sound.textContent = "Audio tidak tersedia"; });
    playing = true;
    play.textContent = "Jeda";
    origin = performance.now() - (+slider.value >= script.duration ? 0 : +slider.value * 1000);
    raf = requestAnimationFrame(tick);
  }

  window[renderKey] = {
    setTime(tSec) {
      pause();
      show(tSec);
      return currentTime;
    },
    getState() {
      return {ready: Boolean(window[readyKey]), duration: script.duration, currentTime, shot: orbit.active && currentTime >= 5 ? 'Orbit' : cam.name};
    },
  };

  slider.max = script.duration;
  const startT = params.has("t") ? clamp(+params.get("t") || 0, 0, script.duration) : 0;
  slider.value = startT;
  // Compile cast, prop and depth passes before starting the playback clock.
  // Otherwise the first kitchen render can take longer than the sponge insert.
  show(25.5);
  show(9);
  show(startT);
  ctx.getImageData(0, 0, 1, 1);
  window[readyKey] = true;
  play.disabled = false;

  slider.oninput = () => {
    pause();
    show(+slider.value);
  };
  play.onclick = () => (playing ? pause() : resume());
  $("#reset").onclick = () => {
    pause();
    orbit.active = false;
    resetCamBtn.hidden = true;
    show(0);
  };
  steppedSel.onchange = () => show(+slider.value);
  if (params.get("autoplay") === "1") resume();
}
