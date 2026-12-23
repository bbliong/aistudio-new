/**
 * Stage 8 Full Production Episode v2.1 Three.js Player (Imajinasi Naoki — 12 Cast, Naoki r005).
 *
 * v2.1 upgrades:
 * - Bidirectional floor grounding (|soleY| < 0.002m for planted actors; zero foot hovering/sinking).
 * - Per-foot FK-tracked cel-soft contact shadows + warm ambient body shadow.
 * - Bluey-inspired living room set modeled after project/showcase/backgrounds/living_room.jpg
 *   (wood-plank floor, striped cream wallpaper, patterned coral rug with fringe, framed landscape art,
 *   rounded coral sofa + throw pillows, sideboard, potted monstera plants, sunlit curtains, bookshelf).
 * - Strict zero-silent-drop control tracking + automated hover/slide/separation audit in runAudit().
 * - Clip segment loading & loop wrapping for seamless continuous footsteps.
 */
import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { loadActor } from "../../showcase/engine/production/actor.js";
import { solveTwoLinkArmReach } from "../../showcase/engine/production/arm-reach.js";
import { evaluatePropHandoff } from "../../showcase/engine/production/prop-handoff.js";
import { evaluateEpisodeV2Frame } from "./naoki_episode_v2_eval.js";

const qs = new URLSearchParams(location.search);
let currentMode = qs.get("mode") === "blocking" ? "blocking" : "acting";

const canvas = document.querySelector("#stage");
const captionEl = document.querySelector("#caption");
const hudEl = document.querySelector("#hud");
const statusEl = document.querySelector("#status");
const slider = document.querySelector("#frameSlider");
const playBtn = document.querySelector("#playBtn");
const modeBtn = document.querySelector("#modeBtn");
const audioEl = document.querySelector("#epAudio");

const draco = new DRACOLoader().setDecoderPath("/project/showcase/studio/draco/");
const loader = new GLTFLoader().setDRACOLoader(draco);

const renderer = new T.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
renderer.outputColorSpace = T.SRGBColorSpace;
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.03;

const scene = new T.Scene();
scene.background = new T.Color(0xf6ecd8);
const warmFogColor = new T.Color(0xf2e4ce);
scene.fog = new T.Fog(warmFogColor, 40, 60);

const camera = new T.PerspectiveCamera(32, 16 / 9, 0.05, 60);

// Warm pastel daylight matching living_room.jpg
const hemiLight = new T.HemisphereLight(0xfffbf0, 0xebc89e, 1.44);
const keyLight = new T.DirectionalLight(0xfff1d4, 1.50);
keyLight.position.set(3.2, 5.0, 3.8);
const fillLight = new T.DirectionalLight(0xdceeff, 0.54);
fillLight.position.set(-3.4, 2.8, 3.2);
scene.add(hemiLight, keyLight, fillLight);

// --- Procedural Canvas Textures for Bluey-style pastel warmth (zero external asset deps) ---
function makeWoodFloorTexture() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#f2c687";
  ctx.fillRect(0, 0, 512, 512);
  const plankH = 64;
  const tones = ["#f4ca8c", "#efc07f", "#f6cf95", "#ebc080", "#f2c788", "#eabb78", "#f5cd91", "#edc283"];
  for (let row = 0; row < 8; row++) {
    const y = row * plankH;
    ctx.fillStyle = tones[row % tones.length];
    ctx.fillRect(0, y, 512, plankH);
    // Subtle wood grain lines
    ctx.strokeStyle = "rgba(182, 122, 62, 0.14)";
    ctx.lineWidth = 1.5;
    for (let g = 0; g < 3; g++) {
      ctx.beginPath();
      ctx.moveTo(0, y + 14 + g * 18);
      ctx.bezierCurveTo(170, y + 10 + g * 18, 340, y + 20 + g * 18, 512, y + 14 + g * 18);
      ctx.stroke();
    }
    // Horizontal seam
    ctx.strokeStyle = "rgba(166, 108, 56, 0.34)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(512, y + 0.5);
    ctx.stroke();
    // Staggered vertical plank joints
    const jointX = ((row * 173 + 95) % 440) + 36;
    ctx.beginPath();
    ctx.moveTo(jointX, y);
    ctx.lineTo(jointX, y + plankH);
    ctx.stroke();
  }
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.wrapS = T.RepeatWrapping;
  tex.wrapT = T.RepeatWrapping;
  tex.repeat.set(4.5, 4.5);
  return tex;
}

function makeWallpaperTexture() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#f9f1d0";
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = "#f2e7bd";
  for (let x = 0; x < 256; x += 32) {
    ctx.fillRect(x, 0, 14, 256);
  }
  ctx.strokeStyle = "rgba(214, 198, 150, 0.35)";
  ctx.lineWidth = 1;
  for (let x = 0; x < 256; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x + 0.5, 0);
    ctx.lineTo(x + 0.5, 256);
    ctx.stroke();
  }
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.wrapS = T.RepeatWrapping;
  tex.wrapT = T.RepeatWrapping;
  tex.repeat.set(8, 2);
  return tex;
}

function makeRugTexture() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 320;
  const ctx = c.getContext("2d");
  // Warm coral-terracotta rug matching living_room.jpg
  ctx.fillStyle = "#f09986";
  ctx.fillRect(0, 0, 512, 320);
  // Outer pastel cream border
  ctx.strokeStyle = "#f9e9d2";
  ctx.lineWidth = 14;
  ctx.strokeRect(20, 18, 472, 284);
  // Inner coral stripe
  ctx.strokeStyle = "#e27c69";
  ctx.lineWidth = 8;
  ctx.strokeRect(42, 38, 428, 244);
  // Center geometric diamond medallion
  ctx.fillStyle = "#f7d4be";
  ctx.beginPath();
  ctx.moveTo(256, 62);
  ctx.lineTo(426, 160);
  ctx.lineTo(256, 258);
  ctx.lineTo(86, 160);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#f9efe0";
  ctx.beginPath();
  ctx.moveTo(256, 98);
  ctx.lineTo(366, 160);
  ctx.lineTo(256, 222);
  ctx.lineTo(146, 160);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#e8997e";
  ctx.beginPath();
  ctx.moveTo(256, 128);
  ctx.lineTo(312, 160);
  ctx.lineTo(256, 192);
  ctx.lineTo(200, 160);
  ctx.closePath();
  ctx.fill();
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}

function makePaintingTexture() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 176;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#e4f2f8";
  ctx.fillRect(0, 0, 256, 176);
  // Soft sun & cloud
  ctx.fillStyle = "#fff5d2";
  ctx.beginPath();
  ctx.arc(198, 44, 20, 0, Math.PI * 2);
  ctx.fill();
  // Pastel rolling hills matching living_room.jpg framed picture
  ctx.fillStyle = "#b8d7a6";
  ctx.beginPath();
  ctx.moveTo(0, 128);
  ctx.quadraticCurveTo(70, 74, 150, 114);
  ctx.quadraticCurveTo(210, 88, 256, 118);
  ctx.lineTo(256, 176);
  ctx.lineTo(0, 176);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#f2c794";
  ctx.beginPath();
  ctx.moveTo(0, 148);
  ctx.quadraticCurveTo(110, 112, 256, 144);
  ctx.lineTo(256, 176);
  ctx.lineTo(0, 176);
  ctx.closePath();
  ctx.fill();
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}

function makeSoftShadowTexture() {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
  g.addColorStop(0, "rgba(104, 64, 40, 0.92)");
  g.addColorStop(0.55, "rgba(116, 74, 48, 0.45)");
  g.addColorStop(1, "rgba(116, 74, 48, 0.0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}

const softShadowTex = makeSoftShadowTexture();

function buildLivingRoom() {
  const room = new T.Group();
  const mat = (color, roughness = 0.92) => new T.MeshStandardMaterial({ color, roughness, metalness: 0.02 });

  // Warm honey wood-plank floor
  const floorMat = new T.MeshStandardMaterial({ map: makeWoodFloorTexture(), roughness: 0.86, metalness: 0.02 });
  const floor = new T.Mesh(new T.PlaneGeometry(18, 13), floorMat);
  floor.rotation.x = -Math.PI / 2;
  room.add(floor);

  // Cream vertical-striped wallpaper back wall + white baseboard & crown molding
  const wallMat = new T.MeshStandardMaterial({ map: makeWallpaperTexture(), roughness: 0.96, metalness: 0.01 });
  const backWall = new T.Mesh(new T.PlaneGeometry(18, 6.2), wallMat);
  backWall.position.set(0, 3.1, -2.75);
  room.add(backWall);

  const trimMat = mat(0xfdf8ee, 0.88);
  const baseboard = new T.Mesh(new T.BoxGeometry(18, 0.18, 0.06), trimMat);
  baseboard.position.set(0, 0.09, -2.72);
  const crownMold = new T.Mesh(new T.BoxGeometry(18, 0.16, 0.08), trimMat);
  crownMold.position.set(0, 3.85, -2.71);
  room.add(baseboard, crownMold);

  // Subtle side walls framing left/right edges
  const leftWall = new T.Mesh(new T.PlaneGeometry(10, 6.2), wallMat);
  leftWall.rotation.y = Math.PI / 2;
  leftWall.position.set(-5.6, 3.1, 1.0);
  const rightWall = new T.Mesh(new T.PlaneGeometry(10, 6.2), wallMat);
  rightWall.rotation.y = -Math.PI / 2;
  rightWall.position.set(5.6, 3.1, 1.0);
  room.add(leftWall, rightWall);

  // Patterned coral-terracotta rug with white side fringes (matching living_room.jpg)
  const rugMat = new T.MeshStandardMaterial({ map: makeRugTexture(), roughness: 0.96, metalness: 0.01 });
  const rug = new T.Mesh(new T.BoxGeometry(5.6, 0.018, 3.0), rugMat);
  rug.position.set(0, 0.009, -0.05);
  room.add(rug);
  const fringeMat = mat(0xfaf2e4, 0.96);
  for (let i = -9; i <= 9; i++) {
    const z = -0.05 + i * 0.15;
    const fL = new T.Mesh(new T.BoxGeometry(0.14, 0.01, 0.05), fringeMat);
    fL.position.set(-2.86, 0.006, z);
    const fR = fL.clone();
    fR.position.x = 2.86;
    room.add(fL, fR);
  }

  // Cozy coral-pink sofa (centered slightly back-center, rounded cushions + throw pillows!)
  const sofaGroup = new T.Group();
  const sofaMat = mat(0xf29688, 0.92);
  const sofaDark = mat(0xe38476, 0.93);
  const woodLeg = mat(0xc78f5c, 0.85);
  const sofaBase = new T.Mesh(new T.BoxGeometry(3.3, 0.34, 1.02), sofaDark);
  sofaBase.position.set(0, 0.30, 0);
  sofaGroup.add(sofaBase);
  // Three soft rounded seat cushions
  for (let i = -1; i <= 1; i++) {
    const seat = new T.Mesh(new T.BoxGeometry(0.96, 0.18, 0.88), sofaMat);
    seat.position.set(i * 1.0, 0.54, 0.04);
    const back = new T.Mesh(new T.BoxGeometry(0.96, 0.56, 0.24), sofaMat);
    back.position.set(i * 1.0, 0.86, -0.34);
    sofaGroup.add(seat, back);
  }
  // Rounded armrests
  for (const sx of [-1.62, 1.62]) {
    const arm = new T.Mesh(new T.BoxGeometry(0.28, 0.56, 1.02), sofaDark);
    arm.position.set(sx, 0.44, 0);
    const armTop = new T.Mesh(new T.CylinderGeometry(0.14, 0.14, 1.02, 14), sofaMat);
    armTop.rotation.x = Math.PI / 2;
    armTop.position.set(sx, 0.72, 0);
    sofaGroup.add(arm, armTop);
  }
  // Tapered wooden sofa legs
  for (const [lx, lz] of [[-1.5, 0.38], [1.5, 0.38], [-1.5, -0.38], [1.5, -0.38]]) {
    const leg = new T.Mesh(new T.CylinderGeometry(0.045, 0.032, 0.16, 10), woodLeg);
    leg.position.set(lx, 0.08, lz);
    sofaGroup.add(leg);
  }
  // Pastel throw pillows on sofa (cream & butter yellow)
  const pillow1 = new T.Mesh(new T.BoxGeometry(0.42, 0.36, 0.16), mat(0xfbe2d4, 0.94));
  pillow1.position.set(-1.18, 0.76, -0.10);
  pillow1.rotation.set(-0.18, 0.28, 0.12);
  const pillow2 = new T.Mesh(new T.BoxGeometry(0.42, 0.36, 0.16), mat(0xf7ebb2, 0.94));
  pillow2.position.set(1.18, 0.76, -0.10);
  pillow2.rotation.set(-0.18, -0.26, -0.14);
  sofaGroup.add(pillow1, pillow2);
  sofaGroup.position.set(0.15, 0, -2.05);
  room.add(sofaGroup);

  // Framed pastel landscape painting above left-center wall (matching living_room.jpg)
  const frameOuter = new T.Mesh(new T.BoxGeometry(1.52, 1.06, 0.07), mat(0xc69874, 0.85));
  frameOuter.position.set(-1.75, 2.22, -2.70);
  const frameMatte = new T.Mesh(new T.PlaneGeometry(1.36, 0.90), mat(0xfcf6ea, 0.92));
  frameMatte.position.set(-1.75, 2.22, -2.66);
  const art = new T.Mesh(new T.PlaneGeometry(1.16, 0.74), new T.MeshBasicMaterial({ map: makePaintingTexture() }));
  art.position.set(-1.75, 2.22, -2.65);
  room.add(frameOuter, frameMatte, art);

  // Sunny window with pastel peach curtains & rod on right-back wall
  const winX = 2.65;
  const winBack = new T.Mesh(new T.PlaneGeometry(1.95, 1.62), new T.MeshBasicMaterial({ color: 0xcbe8f7 }));
  winBack.position.set(winX, 2.15, -2.70);
  // Garden foliage hint through window
  const gardenHill = new T.Mesh(new T.CircleGeometry(0.85, 20), new T.MeshBasicMaterial({ color: 0xb7dca3 }));
  gardenHill.position.set(winX + 0.2, 1.55, -2.69);
  room.add(winBack, gardenHill);
  for (const [w, h, x, y] of [
    [2.10, 0.10, winX, 2.98], [2.10, 0.10, winX, 1.32],
    [0.10, 1.75, winX - 1.00, 2.15], [0.10, 1.75, winX + 1.00, 2.15],
    [0.06, 1.62, winX, 2.15], [1.95, 0.06, winX, 2.15],
  ]) {
    const bar = new T.Mesh(new T.BoxGeometry(w, h, 0.08), trimMat);
    bar.position.set(x, y, -2.66);
    room.add(bar);
  }
  const rod = new T.Mesh(new T.CylinderGeometry(0.03, 0.03, 2.65, 12), woodLeg);
  rod.rotation.z = Math.PI / 2;
  rod.position.set(winX, 3.12, -2.54);
  room.add(rod);
  const curtainMat = mat(0xfce0d4, 0.94);
  for (const cx of [winX - 1.06, winX + 1.06]) {
    const curtain = new T.Mesh(new T.BoxGeometry(0.46, 2.55, 0.12), curtainMat);
    curtain.position.set(cx, 1.84, -2.54);
    room.add(curtain);
  }

  // Soft warm sunlight shaft on the floor (subtle pastel glow)
  const sunBeam = new T.Mesh(
    new T.PlaneGeometry(2.6, 3.2),
    new T.MeshBasicMaterial({ color: 0xfff7dc, transparent: true, opacity: 0.16, depthWrite: false })
  );
  sunBeam.rotation.x = -Math.PI / 2;
  sunBeam.rotation.z = -0.22;
  sunBeam.position.set(2.1, 0.022, -0.55);
  room.add(sunBeam);

  // Potted leafy plant next to sofa (patterned cream pot + wooden stand + green leaves)
  function addPottedPlant(px, pz, scale = 1.0) {
    const p = new T.Group();
    const stand = new T.Mesh(new T.CylinderGeometry(0.18, 0.21, 0.24, 12), woodLeg);
    stand.position.y = 0.12;
    const pot = new T.Mesh(new T.CylinderGeometry(0.20, 0.15, 0.28, 16), mat(0xf6ead6, 0.88));
    pot.position.y = 0.34;
    const potStripe = new T.Mesh(new T.CylinderGeometry(0.185, 0.175, 0.06, 16), mat(0xd8a37d, 0.88));
    potStripe.position.y = 0.34;
    p.add(stand, pot, potStripe);
    const leafMat = mat(0x7eb882, 0.82);
    const leafLight = mat(0x95cc96, 0.82);
    for (let i = 0; i < 7; i++) {
      const a = (i * Math.PI * 2) / 7;
      const leaf = new T.Mesh(new T.SphereGeometry(0.14, 10, 8), i % 2 === 0 ? leafMat : leafLight);
      leaf.scale.set(1.2, 0.35, 0.85);
      leaf.position.set(Math.cos(a) * 0.20, 0.62 + (i % 3) * 0.14, Math.sin(a) * 0.20);
      leaf.rotation.set(0.35, -a, 0.25);
      p.add(leaf);
    }
    p.position.set(px, 0, pz);
    p.scale.setScalar(scale);
    room.add(p);
  }
  addPottedPlant(2.35, -2.15, 1.08);
  addPottedPlant(-2.35, -2.25, 0.78);

  // Warm wooden bookshelf with colorful storybooks & toy bins on far left
  const shelfGroup = new T.Group();
  const shelfMat = mat(0xd49b6a, 0.86);
  const shelfInner = mat(0xc28757, 0.90);
  const shelfBody = new T.Mesh(new T.BoxGeometry(1.18, 1.56, 0.44), shelfMat);
  shelfBody.position.set(0, 0.78, 0);
  shelfGroup.add(shelfBody);
  for (const sy of [0.36, 0.84, 1.28]) {
    const bay = new T.Mesh(new T.BoxGeometry(1.02, 0.34, 0.38), shelfInner);
    bay.position.set(0, sy, 0.05);
    shelfGroup.add(bay);
  }
  const bookColors = [0xe87d6b, 0x74a9d8, 0xf2c557, 0x82c490, 0xd88ec4];
  for (let i = 0; i < 5; i++) {
    const bk = new T.Mesh(new T.BoxGeometry(0.12, 0.28 + (i % 2) * 0.04, 0.24), mat(bookColors[i], 0.82));
    bk.position.set(-0.34 + i * 0.15, 1.26, 0.12);
    shelfGroup.add(bk);
  }
  // Toy bin on bottom shelf
  const toyBin = new T.Mesh(new T.BoxGeometry(0.46, 0.24, 0.30), mat(0xf2d9b8, 0.90));
  toyBin.position.set(-0.22, 0.32, 0.12);
  const toyBin2 = new T.Mesh(new T.BoxGeometry(0.36, 0.20, 0.28), mat(0x9ecde0, 0.90));
  toyBin2.position.set(0.26, 0.30, 0.12);
  shelfGroup.add(toyBin, toyBin2);
  shelfGroup.position.set(-3.45, 0, -2.30);
  room.add(shelfGroup);

  // Cute round pastel floor cushions at front-outer edges of rug (matching living_room.jpg, clear of cast!)
  function addFloorCushion(x, z, col) {
    const cush = new T.Mesh(new T.SphereGeometry(0.30, 18, 12), mat(col, 0.94));
    cush.scale.set(1.15, 0.38, 1.05);
    cush.position.set(x, 0.10, z);
    room.add(cush);
  }
  addFloorCushion(-2.85, 0.95, 0xf5b3c4); // pastel pink
  addFloorCushion(-2.35, 1.22, 0xf6de8a); // butter yellow
  addFloorCushion(2.80, 1.05, 0x9bd7d4);  // soft aqua

  scene.add(room);
}

function buildCrownProp() {
  const crown = new T.Group();
  const gold = new T.MeshStandardMaterial({ color: 0xf7b727, roughness: 0.38, metalness: 0.22 });
  const trim = new T.MeshStandardMaterial({ color: 0xffd24c, roughness: 0.32, metalness: 0.2 });
  const gemRed = new T.MeshStandardMaterial({ color: 0xe6524b, roughness: 0.25, metalness: 0.1 });
  const gemBlue = new T.MeshStandardMaterial({ color: 0x3b8ed6, roughness: 0.25, metalness: 0.1 });

  const band = new T.Mesh(new T.CylinderGeometry(0.145, 0.132, 0.075, 24), gold);
  band.position.y = 0.038;
  crown.add(band);
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI * 2) / 6;
    const x = Math.sin(a) * 0.125;
    const z = Math.cos(a) * 0.125;
    const spike = new T.Mesh(new T.ConeGeometry(0.052, 0.12, 5), trim);
    spike.position.set(x, 0.115, z);
    const pearl = new T.Mesh(new T.SphereGeometry(0.022, 12, 12), i % 2 === 0 ? gemRed : gemBlue);
    pearl.position.set(x, 0.175, z);
    crown.add(spike, pearl);
  }
  scene.add(crown);
  return crown;
}

function buildToyCityProp() {
  const city = new T.Group();
  const mat = (c) => new T.MeshStandardMaterial({ color: c, roughness: 0.85, metalness: 0.03 });
  const towers = [
    [-2.55, 0.45, -1.55, 0.56, 0.90, 0.56, 0xf2b56b],
    [-1.80, 0.32, -1.72, 0.62, 0.64, 0.52, 0x8cc2e8],
    [1.85, 0.38, -1.55, 0.60, 0.76, 0.56, 0xf29f9b],
    [2.60, 0.50, -1.65, 0.54, 1.00, 0.54, 0x9cd1a5],
  ];
  for (const [x, y, z, w, h, d, col] of towers) {
    const box = new T.Mesh(new T.BoxGeometry(w, h, d), mat(col));
    box.position.set(x, y, z);
    const roof = new T.Mesh(new T.ConeGeometry(w * 0.65, 0.38, 4), mat(0xf6d469));
    roof.rotation.y = Math.PI / 4;
    roof.position.set(x, y + h * 0.5 + 0.19, z);
    // Cute pastel window square on each toy castle tower
    const win = new T.Mesh(new T.BoxGeometry(w * 0.36, h * 0.24, 0.03), mat(0xfff5dc));
    win.position.set(x, y + h * 0.12, z + d * 0.5 + 0.01);
    city.add(box, roof, win);
  }
  for (const [x, z, col] of [[-1.05, -1.48, 0xf4c77b], [1.05, -1.48, 0xa8d4f0]]) {
    const pil = new T.Mesh(new T.BoxGeometry(0.54, 0.20, 0.46), mat(col));
    pil.position.set(x, 0.10, z);
    city.add(pil);
  }
  city.visible = false;
  scene.add(city);
  return city;
}

function buildSoupBowlProp() {
  const grp = new T.Group();
  const bowlMat = new T.MeshStandardMaterial({ color: 0xe76f51, roughness: 0.55 });
  const soupMat = new T.MeshStandardMaterial({ color: 0xf4c95d, roughness: 0.35 });
  const spoonMat = new T.MeshStandardMaterial({ color: 0xb6824d, roughness: 0.78 });
  const bowl = new T.Mesh(new T.CylinderGeometry(0.24, 0.16, 0.18, 24), bowlMat);
  bowl.position.y = 0.09;
  const soup = new T.Mesh(new T.CylinderGeometry(0.21, 0.21, 0.03, 24), soupMat);
  soup.position.y = 0.165;
  const spoon = new T.Mesh(new T.CylinderGeometry(0.018, 0.018, 0.34, 10), spoonMat);
  spoon.position.set(0.09, 0.24, 0);
  spoon.rotation.z = -0.45;
  grp.add(bowl, soup, spoon);
  grp.position.set(0.18, 0.02, 0.45);
  grp.visible = false;
  scene.add(grp);
  return grp;
}

buildLivingRoom();
const crownMesh = buildCrownProp();
const toyCityProp = buildToyCityProp();
const soupBowlProp = buildSoupBowlProp();

async function fetchJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status} fetching ${url}`);
  return res.json();
}

function createContactShadow(radius, opacity = 0.30) {
  const mat = new T.MeshBasicMaterial({
    map: softShadowTex,
    transparent: true,
    opacity,
    depthWrite: false,
  });
  const mesh = new T.Mesh(new T.PlaneGeometry(radius * 2, radius * 2), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.022;
  mesh.visible = false;
  scene.add(mesh);
  return mesh;
}

async function initEpisode() {
const sceneData = await fetchJson("/project/movie-generator/scenes/three/naoki-imajinasi-v2.json");
const registry = await fetchJson("/production/registry/candidate.json");
const personalities = (await fetchJson("/" + sceneData.personalities)).characters ?? {};
slider.max = String(sceneData.frameCount);

// Collect strictly every clip referenced across spec.clip, spec.clipSegments, and quadruped fallback
const neededClipsByActor = {};
for (const id of Object.keys(sceneData.cast)) neededClipsByActor[id] = new Set();
for (const cut of sceneData.cuts) {
  for (const [id, spec] of Object.entries(cut.actors)) {
    if (spec.clip) neededClipsByActor[id].add(spec.clip);
    if (Array.isArray(spec.clipSegments)) {
      for (const seg of spec.clipSegments) {
        if (seg.clip) neededClipsByActor[id].add(seg.clip);
      }
    }
    if (spec.quadruped) neededClipsByActor[id].add("AN_Popo_run_chase");
  }
}

const castRuntime = {};
const loadedAssets = {};

for (const [id, spec] of Object.entries(sceneData.cast)) {
  statusEl.textContent = `Memuat ${spec.label} (${spec.revision})…`;
  const profile = await fetchJson("/" + spec.profile);
  const fullClipIndex = await fetchJson("/" + spec.clips);
  const wanted = neededClipsByActor[id];
  const filteredClipIndex = {
    ...fullClipIndex,
    clips: fullClipIndex.clips.filter((c) => wanted.has(c.sourceName ?? c.name)),
  };
  const actorDef = await loadActor(loader, profile, {
    draft: false,
    clipIndex: filteredClipIndex,
    includeUnreviewed: true,
  });
  const inst = actorDef.create();

  const root = new T.Group();
  const rigHolder = new T.Group();
  const scale = spec.stageHeight / profile.asset.restHeight;
  rigHolder.scale.setScalar(scale);
  rigHolder.add(inst.scene);
  root.add(rigHolder);
  root.updateMatrixWorld(true);
  const restBox = new T.Box3().setFromObject(inst.scene);
  const footLift = -restBox.min.y;
  rigHolder.position.y = footLift;
  root.updateMatrixWorld(true);

  // Measure exact rest-pose sole contact Y so bidirectional grounding places mesh soles flush at y=0
  const restContacts = inst.getContacts();
  const restFeet = restContacts.filter((c) => c.joint.startsWith("Foot") || c.joint.startsWith("ToeBase"));
  const restSoleY = restFeet.length ? Math.min(...restFeet.map((f) => f.position[1])) : 0;

  root.visible = false;
  scene.add(root);

  const shadowBody = createContactShadow(id === "naoki" ? 0.36 : 0.28, 0.24);
  const shadowFootL = createContactShadow(id === "naoki" ? 0.14 : 0.11, 0.36);
  const shadowFootR = createContactShadow(id === "naoki" ? 0.14 : 0.11, 0.36);

  const clipMap = new Map(actorDef.clips.map((c) => [c.name, c.index]));
  const clipDurations = new Map(actorDef.clips.map((c) => [c.name, c.duration ?? 0]));
  castRuntime[id] = {
    id, profile, spec, scale, footLift, restSoleY, actorDef, inst, root,
    shadowBody, shadowFootL, shadowFootR, clipMap, clipDurations,
  };
  loadedAssets[id] = {
    characterId: profile.characterId,
    revision: profile.revision,
    decision: registry.candidates?.[id]?.decision ?? "unknown",
    profileSha256: registry.candidates?.[id]?.profileSha256 ?? null,
    assetGlb: profile.asset.glb,
    assetSha256: profile.asset.sha256,
    loadedClipCount: actorDef.clips.length,
    exceptions: profile.exceptions?.length ?? 0,
  };
}

let currentFrame = 1;
let playing = false;
let rafId = null;
let playStartMs = 0;
let playStartFrame = 1;

function resolveActorSocket(actorId, socketName) {
  const entry = castRuntime[actorId];
  if (!entry) throw new Error("Unknown actor for socket: " + actorId);
  entry.root.updateMatrixWorld(true);
  return entry.inst.getSocket(socketName);
}

function wrapTime(t, duration, loop) {
  if (!Number.isFinite(t)) return 0;
  const clamped = Math.max(0, t);
  if (!duration || duration <= 0.05) return clamped;
  return loop ? (clamped % duration) : Math.min(duration, clamped);
}

function sampleSingleActor(entry, pose) {
  entry.root.visible = true;
  entry.shadowBody.visible = true;
  entry.root.position.set(...pose.pos);
  entry.root.rotation.set(0, pose.yaw, 0);
  entry.root.updateMatrixWorld(true);

  const rotations = {};
  for (const [bone, eulerArr] of Object.entries(pose.rotations ?? {})) {
    rotations[bone] = new T.Quaternion().setFromEuler(new T.Euler(eulerArr[0], eulerArr[1], eulerArr[2], "YXZ"));
  }

  const clip = pose.clip && entry.clipMap.has(pose.clip) ? entry.clipMap.get(pose.clip) : null;
  const clipDur = pose.clip ? (entry.clipDurations.get(pose.clip) ?? 0) : 0;
  const sampleTime = wrapTime(pose.clipTime, clipDur, pose.clipLoop !== false);

  const blendClip = pose.blendClip && entry.clipMap.has(pose.blendClip) ? entry.clipMap.get(pose.blendClip) : null;
  const blendDur = pose.blendClip ? (entry.clipDurations.get(pose.blendClip) ?? 0) : 0;
  const blendTime = wrapTime(pose.blendTime ?? pose.clipTime, blendDur, true);

  // Strict control validation & silent-drop counter (must remain 0!)
  const validControls = {};
  const droppedKeys = [];
  for (const [k, v] of Object.entries(pose.controls ?? {})) {
    if (Object.hasOwn(entry.profile.controls, k)) {
      validControls[k] = v;
    } else {
      droppedKeys.push(k);
    }
  }

  entry.inst.sample({
    clip,
    time: sampleTime,
    blendClip,
    blendTime,
    blendWeight: pose.blendWeight ?? 0,
    gaze: pose.gaze,
    dialog: pose.dialog,
    secondary: pose.secondary,
    controls: validControls,
    rotations,
  });
  entry.root.updateMatrixWorld(true);

  // Bidirectional floor grounding (P0.4): planted actors NEVER float above shadow AND NEVER sink below y=0!
  let contacts = entry.inst.getContacts();
  const isSit = pose.clip === "AN_Popo_sit";
  const isQuad = (pose.quadrupedAlpha ?? 0) > 0.5;
  const groundContacts = contacts.filter((c) => {
    if (c.joint.startsWith("Foot") || c.joint.startsWith("ToeBase")) return true;
    if (isSit && c.joint === "Hips") return true;
    if (isQuad && c.joint.startsWith("Hand")) return true;
    return false;
  });

  let soleY = 0;
  if (groundContacts.length) {
    const minY = Math.min(...groundContacts.map((f) => f.position[1]));
    soleY = minY - entry.restSoleY;
    if (pose.planted) {
      if (Math.abs(soleY) > 0.001) {
        entry.root.position.y += -soleY;
        entry.root.updateMatrixWorld(true);
        contacts = entry.inst.getContacts();
        const postContacts = contacts.filter((c) => {
          if (c.joint.startsWith("Foot") || c.joint.startsWith("ToeBase")) return true;
          if (isSit && c.joint === "Hips") return true;
          if (isQuad && c.joint.startsWith("Hand")) return true;
          return false;
        });
        soleY = Math.min(...postContacts.map((f) => f.position[1])) - entry.restSoleY;
      }
    } else if (soleY < -0.002) {
      // Airborne clips (leap/jump/fall) never clip beneath the floor plane
      entry.root.position.y += -soleY;
      entry.root.updateMatrixWorld(true);
      contacts = entry.inst.getContacts();
      soleY = 0;
    }
  }

  // Update soft ambient body shadow + FK-tracked per-foot contact shadows (P1.2)
  const liftAlpha = Math.max(0.28, 1 - Math.max(0, soleY) * 1.4);
  entry.shadowBody.position.set(entry.root.position.x, 0.022, entry.root.position.z);
  entry.shadowBody.material.opacity = 0.22 * liftAlpha;
  entry.shadowBody.scale.setScalar(1 + Math.max(0, soleY) * 0.45);

  const footL = contacts.find((c) => c.joint === "Foot.L");
  const footR = contacts.find((c) => c.joint === "Foot.R");
  if (footL && !isSit) {
    const hL = Math.max(0, footL.position[1] - entry.restSoleY);
    entry.shadowFootL.visible = true;
    entry.shadowFootL.position.set(footL.position[0], 0.024, footL.position[2]);
    entry.shadowFootL.material.opacity = Math.max(0.05, 0.36 * (1 - hL * 2.4));
    entry.shadowFootL.scale.setScalar(1 + hL * 0.8);
  } else {
    entry.shadowFootL.visible = false;
  }
  if (footR && !isSit) {
    const hR = Math.max(0, footR.position[1] - entry.restSoleY);
    entry.shadowFootR.visible = true;
    entry.shadowFootR.position.set(footR.position[0], 0.024, footR.position[2]);
    entry.shadowFootR.material.opacity = Math.max(0.05, 0.36 * (1 - hR * 2.4));
    entry.shadowFootR.scale.setScalar(1 + hR * 0.8);
  } else {
    entry.shadowFootR.visible = false;
  }

  return {
    soleY,
    droppedKeys,
    footL: footL ? [...footL.position] : null,
    footR: footR ? [...footR.position] : null,
    sampleTime,
  };
}

function applyFrame(frameNumber, mode = currentMode, { render = true, cameraOverride = null } = {}) {
  const state = evaluateEpisodeV2Frame(sceneData, frameNumber, { mode, personalities });
  currentFrame = state.frame;

  const cam = cameraOverride ?? state.camera;
  camera.fov = cam.fov ?? state.camera.fov;
  camera.position.set(...(cam.position ?? state.camera.position));
  camera.lookAt(...(cam.lookAt ?? state.camera.lookAt));
  camera.updateProjectionMatrix();

  // S22 atmospheric emotional focus & vignette
  const focusDim = state.atmosphere?.focusDim ?? 0;
  keyLight.intensity = mode === "blocking" ? 1.25 : 1.50 * (1 - focusDim * 0.26);
  hemiLight.intensity = mode === "blocking" ? 1.65 : 1.44 * (1 - focusDim * 0.20);
  scene.fog.near = state.atmosphere?.fogNear ?? 40;
  scene.fog.far = state.atmosphere?.fogFar ?? 60;
  if (canvas?.parentElement) {
    const vig = state.atmosphere?.vignette ?? 0;
    canvas.parentElement.style.boxShadow =
      vig > 0.01 ? `inset 0 0 ${Math.round(95 * vig)}px rgba(32, 24, 20, ${(vig * 0.56).toFixed(2)})` : "none";
  }

  toyCityProp.visible = (state.propsState?.toyCity ?? 0) > 0.5;
  soupBowlProp.visible = (state.propsState?.soupBowl ?? 0) > 0.5;
  if (soupBowlProp.visible && Array.isArray(state.propsState?.soupBowlPos)) {
    soupBowlProp.position.set(...state.propsState.soupBowlPos);
  }

  // Hide inactive actors in this cut, sample active actors
  for (const [id, entry] of Object.entries(castRuntime)) {
    if (!state.actors[id]) {
      entry.root.visible = false;
      entry.shadowBody.visible = false;
      entry.shadowFootL.visible = false;
      entry.shadowFootR.visible = false;
    }
  }
  const actorDiagnostics = {};
  for (const [id, pose] of Object.entries(state.actors)) {
    const entry = castRuntime[id];
    if (entry) actorDiagnostics[id] = sampleSingleActor(entry, pose);
  }

  // Evaluate Crown prop AFTER base actor FK poses
  const activeCrownSeg = sceneData.props.crown.segments.find(
    (s) => state.time >= s.start && state.time < s.end
  ) ?? (state.time >= sceneData.durationSec - 1e-3 ? sceneData.props.crown.segments.at(-1) : null);
  const crownOwnersActive = activeCrownSeg && activeCrownSeg.mode !== "hidden" && (
    activeCrownSeg.mode === "socket"
      ? Boolean(state.actors[activeCrownSeg.actorId])
      : Boolean(state.actors[activeCrownSeg.from?.actorId] && state.actors[activeCrownSeg.to?.actorId])
  );
  let crownState = { visible: false, position: [0, -10, 0], quaternion: [0, 0, 0, 1] };
  if (crownOwnersActive) {
    crownState = evaluatePropHandoff(
      { id: "crown", segments: sceneData.props.crown.segments.filter((s) => s.mode !== "hidden") },
      resolveActorSocket,
      state.time
    );
  }
  crownMesh.visible = crownState.visible;
  if (crownState.visible) {
    crownMesh.position.set(...crownState.position);
    crownMesh.quaternion.set(...crownState.quaternion);
    crownMesh.updateMatrixWorld(true);
  }

  // Non-cyclic 2-link analytical Arm-IK on Naoki during S27 crown handoff
  let handReachResult = null;
  for (const [id, pose] of Object.entries(state.actors)) {
    if (!pose.handReachCrown || !crownState.visible) continue;
    const entry = castRuntime[id];
    const hr = pose.handReachCrown;
    const skinIdx = entry.inst.inspect().activeSkin ?? 0;
    const targetArr = [
      crownState.position[0] + (hr.gripOffset?.[0] ?? 0),
      crownState.position[1] + (hr.gripOffset?.[1] ?? 0),
      crownState.position[2] + (hr.gripOffset?.[2] ?? 0),
    ];
    handReachResult = solveTwoLinkArmReach(entry.inst.joints, skinIdx, hr.side, targetArr, {
      weight: hr.weight,
      shoulderAssist: 0.3,
    });
    entry.root.updateMatrixWorld(true);
  }

  if (render) renderer.render(scene, camera);
  slider.value = String(state.frame);
  hudEl.textContent = `${state.cutId} · f${state.frame}/${sceneData.frameCount} · ${state.time.toFixed(2)}s · ${Object.keys(state.actors).length} aktor`;
  captionEl.textContent = state.caption;
  return { state, crownState, handReachResult, actorDiagnostics };
}

function getActorHeadCamera(actorId, { dist = 0.72, yBias = 0.0, sideOffset = 0.10, fov = 26 } = {}) {
  const entry = castRuntime[actorId];
  if (!entry) return null;
  entry.root.updateMatrixWorld(true);
  const headList = entry.inst.joints.get("Head");
  const head = headList?.[0];
  const headPos = new T.Vector3();
  if (head) head.getWorldPosition(headPos);
  else headPos.set(entry.root.position.x, entry.spec.stageHeight * 0.78, entry.root.position.z);

  const yaw = entry.root.rotation.y;
  const fwdX = Math.sin(yaw);
  const fwdZ = Math.cos(yaw);
  const rightX = Math.cos(yaw);
  const rightZ = -Math.sin(yaw);
  const lookY = headPos.y + yBias;
  return {
    position: [
      headPos.x + fwdX * dist + rightX * sideOffset,
      lookY + 0.04,
      headPos.z + fwdZ * dist + rightZ * sideOffset,
    ],
    lookAt: [headPos.x, lookY, headPos.z],
    fov,
  };
}

function runAudit() {
  // 1. S27 crown handoff boundary continuity
  const s27 = sceneData.cuts.find((c) => c.id === "S27");
  const handoffStart = s27.start + 1.85;
  const handoffEnd = s27.start + 2.45;
  const boundaryJumps = [];
  for (const bSec of [handoffStart, handoffEnd]) {
    const fPrev = Math.max(1, Math.round((bSec - 1 / sceneData.fps) * sceneData.fps) + 1);
    const fCur = Math.round(bSec * sceneData.fps) + 1;
    const a = applyFrame(fPrev, "acting", { render: false }).crownState.position;
    const b = applyFrame(fCur, "acting", { render: false }).crownState.position;
    const dist = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    boundaryJumps.push({ boundarySec: Number(bSec.toFixed(2)), jumpMeters: Number(dist.toFixed(4)), pass: dist < 0.25 });
  }

  // 2. Full-episode automated audit: droppedControlKeys, maxFootHoverMeters, maxFootSinkMeters,
  //    footSlidingMeters (verifying locomotion clips loop & feet actually step!), and S01/S30 separation
  const LOCOMOTION_SET = new Set([
    "AN_Mixamo_Walk", "MESHY_Walking", "MESHY_Sneaky_Walk_inplace",
    "AN_Mixamo_Jogging", "AN_Mixamo_FastRun", "MESHY_Running",
    "AN_Popo_walk", "AN_Popo_run", "AN_Popo_run_chase", "AN_Popo_start_sprint",
  ]);
  let droppedControlKeys = 0;
  const droppedExamples = [];
  let maxFootHoverMeters = 0;
  let maxFootHoverDetail = null;
  let maxFootSinkMeters = 0;
  let maxFootSlideMeters = 0;
  let nonLocomotionSlides = 0;
  let frozenLocomotionFrames = 0;
  let activeExpressionFrames = 0;
  let totalActorSamples = 0;

  for (const cut of sceneData.cuts) {
    const sampleFracs = [0.12, 0.36, 0.62, 0.86];
    for (const frac of sampleFracs) {
      const f = Math.min(sceneData.frameCount - 1, Math.max(1, Math.round((cut.start + cut.durationSec * frac) * sceneData.fps) + 1));
      const res0 = applyFrame(f, "acting", { render: false });
      const res1 = applyFrame(f + 1, "acting", { render: false });
      for (const [id, diag] of Object.entries(res0.actorDiagnostics)) {
        const pose = res0.state.actors[id];
        totalActorSamples++;
        if (Object.keys(pose.controls).length > 0) activeExpressionFrames++;
        if (diag.droppedKeys.length) {
          droppedControlKeys += diag.droppedKeys.length;
          if (droppedExamples.length < 10) droppedExamples.push({ cutId: cut.id, id, keys: diag.droppedKeys });
        }
        if (pose.planted) {
          const hover = Math.max(0, diag.soleY);
          if (hover > maxFootHoverMeters) {
            maxFootHoverMeters = hover;
            maxFootHoverDetail = { cutId: cut.id, frame: f, actorId: id, soleY: Number(diag.soleY.toFixed(4)) };
          }
        }
        const sink = Math.max(0, -diag.soleY);
        if (sink > maxFootSinkMeters) maxFootSinkMeters = sink;

        // Compare consecutive frames (f -> f+1, dt = 1/30s) inside the same cut
        if (res1.state.cutId === cut.id && res1.state.actors[id] && res1.actorDiagnostics[id]) {
          const p1 = res1.state.actors[id];
          const d1 = res1.actorDiagnostics[id];
          const bodyDist = Math.hypot(p1.pos[0] - pose.pos[0], p1.pos[2] - pose.pos[2]);
          const speedMps = bodyDist * sceneData.fps;
          if (speedMps > 0.18) {
            if (!LOCOMOTION_SET.has(pose.clip) && !LOCOMOTION_SET.has(p1.clip)) {
              nonLocomotionSlides++;
            }
            if (p1.clip === pose.clip && Math.abs(d1.sampleTime - diag.sampleTime) < 1e-3) {
              frozenLocomotionFrames++;
            }
          } else if (pose.planted && d1.footL && diag.footL && d1.footR && diag.footR && bodyDist < 0.001) {
            const stanceShift = Math.min(
              Math.hypot(d1.footL[0] - diag.footL[0], d1.footL[2] - diag.footL[2]),
              Math.hypot(d1.footR[0] - diag.footR[0], d1.footR[2] - diag.footR[2])
            );
            if (stanceShift > maxFootSlideMeters) maxFootSlideMeters = stanceShift;
          }
        }
      }
    }
  }

  // Check pairwise actor XZ separation on S01 and S30 wide 12-cast shots
  const minSeparationByCut = {};
  for (const cid of ["S01", "S30"]) {
    const cut = sceneData.cuts.find((c) => c.id === cid);
    const f = Math.round((cut.start + cut.durationSec * 0.5) * sceneData.fps) + 1;
    const st = applyFrame(f, "acting", { render: false }).state;
    const entries = Object.entries(st.actors);
    let minD = Infinity;
    for (let i = 0; i < entries.length; i++) {
      for (let j = i + 1; j < entries.length; j++) {
        const a = entries[i][1].pos, b = entries[j][1].pos;
        const d = Math.hypot(a[0] - b[0], a[2] - b[2]);
        if (d < minD) minD = d;
      }
    }
    minSeparationByCut[cid] = Number(minD.toFixed(3));
  }

  // 3. 3x seek determinism on S22 late frame
  const fTest = sceneData.qaFrames[8];
  const r1 = applyFrame(fTest, "acting", { render: false });
  applyFrame(15, "acting", { render: false });
  applyFrame(sceneData.frameCount - 5, "acting", { render: false });
  const r2 = applyFrame(fTest, "acting", { render: false });
  const seekDeterministic = JSON.stringify(r1.state) === JSON.stringify(r2.state);

  const footHoverPass = maxFootHoverMeters <= 0.02;
  const footSinkPass = maxFootSinkMeters <= 0.015;
  const footSlidePass = nonLocomotionSlides === 0 && frozenLocomotionFrames === 0;
  const expressionPass = droppedControlKeys === 0 && activeExpressionFrames === totalActorSamples;
  const separationPass = (minSeparationByCut.S01 ?? 0) >= 0.60 && (minSeparationByCut.S30 ?? 0) >= 0.60;

  applyFrame(currentFrame, currentMode, { render: true });
  return {
    sceneId: sceneData.id,
    version: "v2.1",
    frameCount: sceneData.frameCount,
    durationSec: sceneData.durationSec,
    fps: sceneData.fps,
    castLoaded: Object.keys(loadedAssets).length,
    loadedAssets,
    droppedControlKeys,
    droppedExamples,
    activeExpressionFrames,
    totalActorSamples,
    maxFootHoverMeters: Number(maxFootHoverMeters.toFixed(4)),
    maxFootHoverDetail,
    maxFootSinkMeters: Number(maxFootSinkMeters.toFixed(4)),
    footSlidingMeters: Number(maxFootSlideMeters.toFixed(4)),
    nonLocomotionSlides,
    frozenLocomotionFrames,
    minSeparationByCut,
    footHoverPass,
    footSinkPass,
    footSlidePass,
    expressionPass,
    separationPass,
    boundaryJumps,
    seekDeterministic,
    allPass:
      Object.keys(loadedAssets).length === 12 &&
      seekDeterministic &&
      boundaryJumps.every((b) => b.pass) &&
      footHoverPass &&
      footSinkPass &&
      footSlidePass &&
      expressionPass &&
      separationPass,
  };
}

// Interactive UI controls
function stop() {
  playing = false;
  playBtn.textContent = "Putar";
  if (rafId) cancelAnimationFrame(rafId);
  audioEl?.pause();
}

function tick(now) {
  if (!playing) return;
  const elapsed = (now - playStartMs) / 1000;
  const nextFrame = playStartFrame + Math.floor(elapsed * sceneData.fps);
  if (nextFrame > sceneData.frameCount) {
    stop();
    applyFrame(sceneData.frameCount);
    return;
  }
  applyFrame(nextFrame);
  rafId = requestAnimationFrame(tick);
}

playBtn.onclick = () => {
  if (playing) return stop();
  if (currentFrame >= sceneData.frameCount) currentFrame = 1;
  playing = true;
  playBtn.textContent = "Jeda";
  playStartMs = performance.now();
  playStartFrame = currentFrame;
  if (currentMode === "acting" && audioEl) {
    audioEl.currentTime = (currentFrame - 1) / sceneData.fps;
    audioEl.play().catch(() => {});
  }
  rafId = requestAnimationFrame(tick);
};

modeBtn.onclick = () => {
  currentMode = currentMode === "acting" ? "blocking" : "acting";
  modeBtn.textContent = currentMode === "acting" ? "Mode: Berakting + Audio" : "Mode: Blocking Tanpa Dialog";
  if (currentMode === "blocking") audioEl?.pause();
  applyFrame(currentFrame);
};

slider.oninput = () => {
  stop();
  applyFrame(Number(slider.value));
};

document.querySelectorAll("[data-cut]").forEach((btn) => {
  btn.onclick = () => {
    stop();
    const cut = sceneData.cuts.find((c) => c.id === btn.dataset.cut);
    if (cut) applyFrame(Math.round(cut.start * sceneData.fps) + 1);
  };
});

applyFrame(1, currentMode, { render: true });
statusEl.textContent = `Siap · Episode v2.1 · 12/12 karakter produksi aktif (Naoki r005 + 11 kucing Halo) · ${sceneData.cuts.length} shot (${sceneData.durationSec} dtk / ${sceneData.frameCount} frame).`;

window.__EPISODE_V2__ = {
  ready: true,
  frameCount: sceneData.frameCount,
  fps: sceneData.fps,
  qaFrames: sceneData.qaFrames,
  loadedAssets,
  setFrame: (f, mode = currentMode, opts = {}) => {
    currentMode = mode;
    return applyFrame(f, mode, { render: true, cameraOverride: opts.cameraOverride ?? null });
  },
  getActorHeadCamera,
  runAudit,
};
}
initEpisode().catch((err) => {
  window.__EPISODE_V2_ERR__ = String(err?.stack || err);
  statusEl.textContent = "ERROR: " + (err?.message || err);
  console.error(err);
});
