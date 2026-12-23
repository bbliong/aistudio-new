// Imajinasi Naoki v2 — standar movie-generator (poncat old town):
// dunia interior prosedural berlapis + tekstur cat canvas + grease-pencil
// color (castle_ink: hatch graphite dua skala, wash, pita cahaya matahari,
// bayangan ungu) + cel pencil di karakter (poncat_parkour) + kamera
// mengikuti panel storyboard komik 3D shot 1-9 + penutup.
// HTML tipis + JSON koreografi + window.drawFrame(n) deterministik.
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {DRACOLoader} from 'three/addons/loaders/DRACOLoader.js';

const cfg = await (await fetch(new URL('../scenes/three/naoki-imajinasi.json', import.meta.url))).json();
const episode = new URLSearchParams(location.search).has('episode');
if(episode) Object.assign(cfg,{width:960,height:540,duration:90,fps:30,frameCount:2700,qaFrames:Array.from({length:30},(_,i)=>i*90+46)});
const wrap = document.getElementById('wrap');
const captionEl = document.getElementById('caption');
const titleEl = document.getElementById('title');

const renderer = new THREE.WebGLRenderer({antialias: false, preserveDrawingBuffer: true});
renderer.setSize(cfg.width, cfg.height, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.18;
wrap.prepend(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xf7d9ae);
scene.fog = new THREE.FogExp2(0xf2c99b, 0.028);
const camera = new THREE.PerspectiveCamera(55, cfg.width / cfg.height, 0.08, 80);

// Cahaya hangat sore seperti poncat: key matahari + hemisphere peach.
scene.add(new THREE.HemisphereLight(0xfff6e2, 0xd98a63, 1.85));
const sun = new THREE.DirectionalLight(0xffdfae, 2.3);
sun.position.set(-6, 5.5, 3.5);
scene.add(sun);
const fill = new THREE.DirectionalLight(0xffc4a3, 0.65);
fill.position.set(5, 3, 6);
scene.add(fill);
const lampLight = new THREE.PointLight(0xffb36b, 12, 9, 1.8);
lampLight.position.set(-4.3, 2.5, -1.6);
scene.add(lampLight);

// ---------- tekstur cat canvas (pola rooftop_surfaces) ----------
let seed = 731;
const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
function paint(draw, size = 1024) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d');
  const fill = (col, x, y, w, h) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  draw(g, fill);
  for (let i = 0; i < 26000; i++) fill(rnd() < .5 ? '#5a2c3c14' : '#fff1ce26', rnd() * size, rnd() * size, 1 + rnd() * 4, 1 + rnd() * 2);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  return t;
}
const woodTex = paint((g, fill) => {
  fill('#b97c46', 0, 0, 1024, 1024);
  for (let j = 0; j < 8; j++) {
    const y = j * 128, grad = g.createLinearGradient(0, y, 0, y + 128);
    grad.addColorStop(0, '#d99a5b'); grad.addColorStop(.5, '#c9854a'); grad.addColorStop(1, '#a96a38');
    fill(grad, 0, y + 2, 1024, 124);
    for (let k = 0; k < 46; k++) { g.strokeStyle = `rgba(90,50,20,${.08 + rnd() * .16})`; g.lineWidth = 1 + rnd() * 2.4; g.beginPath(); const yy = y + 8 + rnd() * 112; g.moveTo(0, yy); g.bezierCurveTo(300, yy + rnd() * 8 - 4, 700, yy + rnd() * 8 - 4, 1024, yy); g.stroke(); }
    fill('#7c4a22', 0, y, 1024, 4); fill('#7c4a22', (j % 3) * 340 + 120, y, 5, 128);
  }
});
const wallTex = paint((g, fill) => {
  fill('#f6e3ba', 0, 0, 1024, 1024);
  for (let i = 0; i < 16; i++) fill(i % 2 ? '#f2d9ac' : '#f9e9c6', i * 64, 0, 64, 1024);
  g.fillStyle = '#e8b87d55';
  for (let j = 0; j < 8; j++) for (let i = 0; i < 16; i++) { g.beginPath(); g.arc(i * 64 + 32, j * 128 + (i % 2) * 64 + 32, 5, 0, 7); g.fill(); }
});
const rugTex = paint((g, fill) => {
  fill('#e8836b', 0, 0, 1024, 1024);
  const rings = ['#f2a65a', '#f7d9b0', '#d96a5a', '#f4c48d', '#c9554a'];
  rings.forEach((col, i) => { g.fillStyle = col; g.beginPath(); g.arc(512, 512, 500 - i * 82, 0, 7); g.fill(); });
  g.fillStyle = '#fff3dfcc';
  for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2; g.beginPath(); g.arc(512 + Math.cos(a) * 408, 512 + Math.sin(a) * 408, 17, 0, 7); g.fill(); }
  for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; g.save(); g.translate(512 + Math.cos(a) * 250, 512 + Math.sin(a) * 250); g.rotate(a); fill('#fff3dfaa', -26, -9, 52, 18); g.restore(); }
});
const fabricTex = (base, dot) => paint((g, fill) => {
  fill(base, 0, 0, 512, 512);
  g.fillStyle = dot;
  for (let j = 0; j < 10; j++) for (let i = 0; i < 10; i++) { g.beginPath(); g.arc(i * 52 + (j % 2) * 26 + 13, j * 52 + 26, 6, 0, 7); g.fill(); }
}, 512);
const doorTex = paint((g, fill) => {
  fill('#e8e2d4', 0, 0, 512, 1024);
  for (let k = 0; k < 90; k++) { g.strokeStyle = `rgba(150,130,105,${.06 + rnd() * .12})`; g.lineWidth = 1 + rnd() * 3; g.beginPath(); const x = rnd() * 512; g.moveTo(x, 0); g.lineTo(x + rnd() * 30 - 15, 1024); g.stroke(); }
}, 512);

// ---------- material + grease pencil ----------
const inkMats = new Set();
function mat(c, map = null) {
  const m = new THREE.MeshLambertMaterial({color: c, map});
  inkMats.add(m); return m;
}
function graphite() {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, 512, 512);
  let s = 175; const random = () => (s = s * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 3800; i++) {
    const x = random() * 512, y = random() * 512, sg = i < 2600 ? 1 : -1, w = 12 + random() * 57;
    ctx.strokeStyle = 'rgba(28,14,54,' + (.12 + random() * .47) + ')';
    ctx.lineWidth = .7 + random() * 1.8;
    for (const dx of [0, -512]) for (const dy of [0, sg * 512]) {
      ctx.beginPath(); ctx.moveTo(x + dx, y + dy);
      ctx.quadraticCurveTo(x + dx + w * .46, y + dy - sg * w * .36 + random() * 2, x + dx + w, y + dy - sg * w * .74);
      ctx.stroke();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
const strokes = {value: graphite()};
const inkTime = {value: 0};
// finish grease-pencil adaptasi castle_ink untuk interior hangat.
const inkFinish = `
 vec3 P=inkPosition;
 vec2 paper=vec2(P.x+.51*P.z,P.y+.74*P.z);
 float hatch=1.-texture2D(strokes,paper*.95).r;
 float wash=texture2D(strokes,paper*.09).r;
 float shade=dot(inverseTransformDirection(normal,viewMatrix),normalize(vec3(-.55,.73,.36)));
 float sunB=smoothstep(.30,.42,shade+.13*wash);
 float shadowBand=sin(P.x*1.35+P.y*.62+P.z*.88)+.54*sin(P.x*3.1-P.z*.45);
 sunB*=mix(.48,1.,smoothstep(-.5,-.38,shadowBand));
 vec3 hue=mix(vec3(.86,.80,1.02),vec3(1.22,1.09,.91),sunB);
 vec3 col=gl_FragColor.rgb*hue;
 col+=vec3(.075,.035,.12)*(1.-sunB);
 col*=1.-(.20-.08*sunB)*hatch-.07*(1.-wash);
 float depth=smoothstep(6.,16.,vFogDepth);
 col=mix(col,vec3(.98,.74,.55),.35*depth);
 gl_FragColor.rgb=col;
`;
function applyInk(m, character = false) {
  if (m.userData.inked) return; m.userData.inked = true;
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {strokes, time: inkTime});
    shader.vertexShader = 'varying vec3 inkPosition;\n' + shader.vertexShader.replace('#include <project_vertex>',
      '#include <project_vertex>\n inkPosition=(modelMatrix*vec4(transformed,1.)).xyz;');
    let frag = shader.fragmentShader;
    if (character) {
      // cel pencil poncat_parkour di karakter
      frag = frag.replace('#include <opaque_fragment>', `
       float facingC=smoothstep(.02,.38,abs(normal.z));
       float lightC=smoothstep(-.55,.65,dot(normal,normalize(vec3(-.4,.8,.45))));
       float celC=smoothstep(.29,.35,lightC);
       float pencilC=smoothstep(.60,.97,sin(dot(gl_FragCoord.xy,vec2(.91,-1.17))));
       outgoingLight=diffuseColor.rgb*mix(vec3(.72,.62,.70),vec3(1.06,.99,.89),.55*lightC+.45*celC);
       outgoingLight*=1.-.15*pencilC*(1.-celC);
       outgoingLight*=mix(vec3(.62,.50,.50),vec3(1.),facingC);
       #include <opaque_fragment>`);
    }
    shader.fragmentShader = 'uniform sampler2D strokes; uniform float time; varying vec3 inkPosition;\n' +
      frag.replace('#include <fog_fragment>', inkFinish);
  };
}

// ---------- pembangun dunia ----------
function add(geo, material, x = 0, y = 0, z = 0, ry = 0, parent = scene) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z); m.rotation.y = ry; parent.add(m); return m;
}
const box = (w, h, d, c, x, y, z, ry = 0, map = null) => add(new THREE.BoxGeometry(w, h, d), mat(c, map), x, y, z, ry);
const ball = (r, c, x, y, z, sx = 1, sy = 1, sz = 1) => { const m = add(new THREE.SphereGeometry(r, 22, 16), mat(c), x, y, z); m.scale.set(sx, sy, sz); return m; };
const cyl = (r1, r2, h, c, x, y, z) => add(new THREE.CylinderGeometry(r1, r2, h, 20), mat(c), x, y, z);
const toyCols = [0xef6f6f, 0xf2b84b, 0x6fb7ef, 0x7fc97f, 0xb48ce8, 0xf28bb4, 0x4fc3b8, 0xf28c4b];

// Lantai kayu bertekstur + karpet pola
const floor = add(new THREE.PlaneGeometry(13, 9.5), mat(0xffffff, woodTex), 0, 0, 0.6);
floor.rotation.x = -Math.PI / 2; woodTex.repeat.set(2.2, 1.6);
const rug = add(new THREE.CircleGeometry(2.75, 44), mat(0xffffff, rugTex), -0.2, 0.015, 0.15);
rug.rotation.x = -Math.PI / 2; rug.scale.set(1.18, 0.82, 1);
// Dinding wallpaper + wainscot + baseboard
const backWall = add(new THREE.PlaneGeometry(13, 5), mat(0xffffff, wallTex), 0, 2.5, -3.1);
wallTex.repeat.set(3, 1.2);
const leftWall = add(new THREE.PlaneGeometry(9.5, 5), mat(0xf3dcb2, wallTex), -5.6, 2.5, 0.6); leftWall.rotation.y = Math.PI / 2;
const rightWall = add(new THREE.PlaneGeometry(9.5, 5), mat(0xf3dcb2, wallTex), 5.6, 2.5, 0.6); rightWall.rotation.y = -Math.PI / 2;
box(13, 0.85, 0.06, 0xe9cfa4, 0, 0.42, -3.06);
box(13, 0.09, 0.09, 0xc98d54, 0, 0.88, -3.04);
box(13, 0.14, 0.1, 0xa96a38, 0, 0.07, -3.03);
// Lukisan + jam + bunting
function picture(x, y, w, h, c1, c2) {
  box(w + .12, h + .12, .06, 0x9a6a3d, x, y, -3.02);
  box(w, h, .04, c1, x, y, -2.99);
  ball(w * .2, c2, x - w * .18, y + h * .12, -2.96, 1, .62, .18);
  ball(w * .26, 0x8fbf7f, x + w * .2, y - h * .22, -2.96, 1.25, .5, .18);
}
picture(-3.9, 3.15, 1.25, .9, 0xbfe3f5, 0xffd54f);
picture(0.9, 3.35, .85, .65, 0xf7d9b0, 0xef6f6f);
const clock = cyl(.34, .34, .07, 0xfff7e8, 2.15, 3.5, -3.0); clock.rotation.x = Math.PI / 2;
box(.05, .26, .03, 0x5d4630, 2.15, 3.58, -2.95); const hand2 = box(.04, .2, .03, 0x5d4630, 2.23, 3.46, -2.95); hand2.rotation.z = -1.1;
for (let i = 0; i < 11; i++) {
  const x = -4.6 + i * .92, y = 4.25 - Math.sin(i / 10 * Math.PI) * .42;
  const flag = add(new THREE.ConeGeometry(.21, .42, 3), mat(toyCols[i % 8]), x, y, -2.95);
  flag.rotation.z = Math.PI; flag.scale.z = .16;
}
// Jendela kiri + tirai + cahaya masuk
box(1.9, 2.5, .1, 0xffffff, -4.15, 2.55, -3.02);
box(1.62, 2.22, .06, 0xbfe8f7, -4.15, 2.55, -2.98);
ball(.3, 0xffd54f, -4.55, 3.25, -2.94, 1, 1, .15);
ball(.34, 0xffffff, -3.75, 2.95, -2.94, 1.5, .55, .15);
box(.07, 2.22, .05, 0xffffff, -4.15, 2.55, -2.95); box(1.62, .07, .05, 0xffffff, -4.15, 2.55, -2.95);
for (const s of [-1, 1]) {
  const cur = cyl(.17, .23, 2.75, s < 0 ? 0xf28bb4 : 0xf2a65a, -4.15 + s * 1.08, 2.5, -2.9);
  cur.scale.z = .55;
}
const shaftMat = new THREE.MeshBasicMaterial({color: 0xffe2a8, transparent: true, opacity: .13, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide});
for (let i = 0; i < 3; i++) {
  const shaft = new THREE.Mesh(new THREE.PlaneGeometry(1.5 - i * .3, 5.2), shaftMat);
  shaft.position.set(-3.4 + i * .55, 1.7, -1.1 + i * .3);
  shaft.rotation.set(.5, .25, .62); scene.add(shaft);
}
// Debu cahaya
{
  const n = 260, pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { pos[i * 3] = -4.6 + rnd() * 6; pos[i * 3 + 1] = .3 + rnd() * 3.2; pos[i * 3 + 2] = -2.6 + rnd() * 4.4; }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  var dust = new THREE.Points(geo, new THREE.PointsMaterial({color: 0xffe9bb, size: .035, transparent: true, opacity: .55, depthWrite: false}));
  scene.add(dust);
}
// Pintu BESAR kanan (storyboard shot 1-2), berengsel, panel timbul
box(2.05, 3.65, .14, 0x9a6a3d, 3.55, 1.82, -3.04);
box(1.78, 3.38, .07, 0x4a3423, 3.55, 1.69, -3.06);
const doorPivot = new THREE.Group(); doorPivot.position.set(2.68, 0, -2.96); scene.add(doorPivot);
{
  const door = add(new THREE.BoxGeometry(1.74, 3.38, .1), mat(0xffffff, doorTex), .87, 1.69, 0, 0, doorPivot);
  for (const py of [.62, 1.55, 2.48]) {
    add(new THREE.BoxGeometry(1.28, .72, .05), mat(0xd9d0bc), .87, py, .07, 0, doorPivot);
    add(new THREE.BoxGeometry(1.1, .56, .04), mat(0xefe8d8), .87, py, .09, 0, doorPivot);
  }
  const knob = add(new THREE.SphereGeometry(.11, 18, 14), mat(0xe8b84b), 1.52, 1.55, .14, 0, doorPivot);
  add(new THREE.CylinderGeometry(.05, .05, .12, 12), mat(0xc9982f), 1.52, 1.55, .06, 0, doorPivot).rotation.x = Math.PI / 2;
}
// Sofa pink besar tengah-kiri + bantal + meja kopi (storyboard)
{
  const sofaTex = fabricTex('#f2a0a0', '#ffffff33');
  const sofaMat = mat(0xffffff, sofaTex);
  const seat = add(new THREE.BoxGeometry(3.3, .62, 1.25), sofaMat, -1.15, .48, -2.25);
  const back = add(new THREE.BoxGeometry(3.3, 1.25, .38), sofaMat, -1.15, 1.25, -2.78); back.rotation.x = -.1;
  for (const s of [-1, 1]) {
    const arm = add(new THREE.CapsuleGeometry(.3, .75, 6, 14), sofaMat, -1.15 + s * 1.62, .95, -2.25);
    arm.rotation.x = Math.PI / 2;
    ball(.34, 0xe88f8f, -1.15 + s * 1.62, 1.28, -1.78);
  }
  for (let i = 0; i < 3; i++) {
    const cush = add(new THREE.BoxGeometry(1.0, .24, 1.05), mat(i % 2 ? 0xf6b1b1 : 0xf0a3a3, sofaTex), -2.18 + i * 1.03, .86, -2.18);
    cush.rotation.x = .06;
  }
  const pilCols = [0xf7d9b0, 0xa8d8b9, 0xf2b84b, 0x9fd4e8];
  pilCols.forEach((c, i) => {
    const p = add(new THREE.BoxGeometry(.58, .58, .2), mat(c, fabricTex('#ffffff', '#00000010')), -2.35 + i * .82, 1.18, -2.52);
    p.rotation.set(-.18, (i % 2 ? .3 : -.3), (i % 2 ? .18 : -.14));
  });
  for (const [x, z] of [[-2.6, -1.75], [.3, -1.75], [-2.6, -2.7], [.3, -2.7]]) cyl(.06, .045, .22, 0x8a5a33, x, .11, z);
  // meja kopi kayu + buku + cangkir
  box(1.9, .1, .95, 0xb97c46, -1.15, .52, -1.05, 0, woodTex);
  for (const [x, z] of [[-1.95, -.7], [-.35, -.7], [-1.95, -1.4], [-.35, -1.4]]) cyl(.05, .04, .5, 0x8a5a33, x, .26, z);
  box(.5, .07, .36, 0x6fb7ef, -1.55, .61, -1.05, .3); box(.44, .06, .32, 0xef6f6f, -1.52, .68, -1.04, .12);
  cyl(.09, .07, .13, 0xffffff, -.7, .64, -1.1);
}
// Rak buku/mainan kanan + buku warna + boneka
{
  box(.14, 2.9, 2.3, 0xa96a38, 5.35, 1.45, -.5);
  for (let i = 0; i < 5; i++) box(.62, .09, 2.3, 0xc98d54, 5.05, .28 + i * .66, -.5, 0, woodTex);
  for (let shelf = 0; shelf < 4; shelf++) {
    let z = -1.5;
    while (z < .45) {
      const w = .09 + rnd() * .09, h = .38 + rnd() * .2;
      if (rnd() < .16) { ball(.17, toyCols[Math.floor(rnd() * 8)], 5.02, .62 + shelf * .66, z + .14); z += .4; }
      else { const b = box(.4, h, w, toyCols[Math.floor(rnd() * 8)], 5.05, .32 + shelf * .66 + h / 2, z + w / 2); b.rotation.x = rnd() < .12 ? .16 : 0; z += w + .015; }
    }
  }
}
// Kasur kecil kiri depan + selimut + bantal bintang
box(2.2, .42, 1.3, 0xffffff, -4.15, .34, 2.15);
box(2.2, .2, 1.3, 0x7fb2e8, -4.15, .62, 2.15, 0, fabricTex('#8fc0ee', '#ffffff44'));
box(.75, .2, .55, 0xffffff, -4.85, .72, 2.15);
ball(.3, 0xf2b84b, -3.5, .78, 2.1, 1, .55, 1);
// Tanaman pojok + lampu lantai
cyl(.34, .27, .55, 0xc9554a, -4.85, .28, -2.35);
for (let i = 0; i < 9; i++) {
  const leaf = ball(.34, i % 2 ? 0x5da85f : 0x47894e, -4.85 + Math.cos(i * 2.4) * .34, 1.05 + (i % 3) * .3, -2.35 + Math.sin(i * 2.4) * .3, 1, .45, .6);
  leaf.rotation.set(rnd(), i, rnd());
}
cyl(.05, .05, 2.1, 0x8a5a33, -4.95, 1.05, -.9);
add(new THREE.ConeGeometry(.42, .55, 20, 1, true), mat(0xffd9a0), -4.95, 2.3, -.9);
ball(.13, 0xffe9bb, -4.95, 2.18, -.9);
// Dapur mainan + perosotan kecil + balok huruf + bola + kereta + rel
box(1.25, 1.0, .6, 0xa8d8b9, -5.0, .5, .55); box(1.25, .09, .65, 0xffffff, -5.0, 1.04, .55);
cyl(.16, .16, .05, 0x444444, -5.25, 1.11, .55); cyl(.13, .13, .05, 0x444444, -4.8, 1.11, .55);
{
  const slide = box(.62, .09, 1.9, 0x9fd4e8, 4.35, .62, 1.75); slide.rotation.x = .52;
  box(.62, .85, .09, 0xf28bb4, 4.35, .45, 2.55);
  for (let i = 0; i < 3; i++) box(.55, .07, .24, 0xf2b84b, 4.35, .2 + i * .3, 2.72 - i * .02);
}
for (let i = 0; i < 14; i++) {
  const b = box(.3, .3, .3, toyCols[i % 8], -3.1 + (i % 5) * .36 + rnd() * .06, .15 + Math.floor(i / 5) * .31, 2.5 + (i % 2) * .12, rnd() * .8);
}
ball(.3, 0xef6f6f, 3.2, .3, 2.2); ball(.22, 0x6fb7ef, 3.75, .22, 1.7); ball(.18, 0xf2b84b, -3.6, .18, .7);
ball(.36, 0xf28bb4, 4.6, .36, .55); ball(.2, 0x7fc97f, 1.9, .2, 2.75);
{
  const track = add(new THREE.TorusGeometry(1.05, .045, 8, 40), mat(0x9a6a3d), 1.65, .05, 2.35);
  track.rotation.x = Math.PI / 2; track.scale.set(1.25, .8, 1);
  box(.58, .3, .34, 0xef6f6f, 1.15, .26, 3.05); box(.3, .34, .34, 0xf2b84b, .95, .5, 3.05);
  box(.5, .26, .34, 0x6fb7ef, 1.82, .24, 3.08); box(.5, .26, .34, 0x7fc97f, 2.42, .24, 2.95, -.3);
  for (const [x, z] of [[.95, 3.22], [1.35, 3.22], [1.68, 3.25], [2.0, 3.25]])
    add(new THREE.CylinderGeometry(.11, .11, .07, 14), mat(0x3a3a44), x, .11, z).rotation.x = Math.PI / 2;
}
// Mangkuk Pobo + bantal huruf B Bobol + bantal beterbangan
const bowl = new THREE.Group(); bowl.position.set(.85, .36, 1.98); bowl.scale.setScalar(.85); scene.add(bowl);
add(new THREE.CylinderGeometry(.42, .24, .3, 24, 1, true), mat(0xffffff), 0, 0, 0, 0, bowl);
add(new THREE.TorusGeometry(.42, .045, 10, 28), mat(0x6fb7ef), 0, .15, 0, 0, bowl).rotation.x = Math.PI / 2;
add(new THREE.CircleGeometry(.24, 20), mat(0xe8e2d4), 0, -.15, 0, 0, bowl).rotation.x = -Math.PI / 2;
const pillowB = add(new THREE.BoxGeometry(.95, 1.15, .42), mat(0xf2b84b, fabricTex('#f6c453', '#ffffff33')), -3.75, .58, -.15);
pillowB.rotation.z = -.08;
const pillows = [];
for (let i = 0; i < 7; i++) {
  const p = add(new THREE.BoxGeometry(.62, .2, .62), mat(toyCols[i % 8], fabricTex('#ffffff', '#00000010')), 0, 0, 0);
  p.userData.home = new THREE.Vector3(-2.4 + i * .78, .13, 2.0 - (i % 2) * .4);
  p.position.copy(p.userData.home); pillows.push(p);
}
// Foreground occluders: daun tanaman + balok besar tepi frame (kedalaman poncat)
const fgPlant = new THREE.Group(); fgPlant.position.set(-3.4, 2.6, 3.6); scene.add(fgPlant);
for (let i = 0; i < 7; i++) {
  const leaf = add(new THREE.SphereGeometry(.5, 16, 12), mat(i % 2 ? 0x47894e : 0x5da85f), Math.cos(i * 2.2) * .55, Math.sin(i * 1.7) * .4, 0, 0, fgPlant);
  leaf.scale.set(1.3, .42, .55); leaf.rotation.z = i * .8;
}
// Siluet Ibu punggung saja
const ibu = new THREE.Group();
const ibuMat = new THREE.MeshBasicMaterial({color: 0x2e1f18});
add(new THREE.CapsuleGeometry(.37, 1.05, 6, 16), ibuMat, 0, 1.12, 0, 0, ibu);
add(new THREE.SphereGeometry(.26, 20, 16), ibuMat, 0, 2.08, 0, 0, ibu);
const hair = add(new THREE.SphereGeometry(.3, 20, 16), ibuMat, 0, 1.98, -.07, 0, ibu); hair.scale.set(1, 1.3, .82);
for (const s of [-1, 1]) { const a = add(new THREE.CapsuleGeometry(.11, .68, 5, 12), ibuMat, s * .46, 1.18, .06, 0, ibu); a.rotation.z = s * .32; }
ibu.visible = false; scene.add(ibu);

// ---------- karakter ----------
const draco = new DRACOLoader(); draco.setDecoderPath('/project/showcase/studio/draco/');
const loader = new GLTFLoader(); loader.setDRACOLoader(draco);
const load = (u) => loader.loadAsync(u);
const [naokiGltf, animLib, faceLib, ...catGltfs] = await Promise.all([
  load(cfg.naoki.model), load(cfg.animationLibrary), load(cfg.faceLibrary),
  ...cfg.cats.map((c) => load(`/project/showcase/characters/${c.id}/${c.id}_showcase.glb`)),
]);
const clipByName = (g, n) => g.animations.find((a) => a.name === n);
function makeActor(gltf, scale) {
  const group = new THREE.Group(); const model = gltf.scene;
  model.scale.setScalar(scale); group.add(model); scene.add(group);
  // blob shadow kontak seperti poncat
  const sh = new THREE.Mesh(new THREE.CircleGeometry(.52, 24),
    new THREE.MeshBasicMaterial({color: 0x4a2438, transparent: true, opacity: .3, depthWrite: false}));
  sh.rotation.x = -Math.PI / 2; sh.position.y = .02; scene.add(sh);
  return {group, model, shadow: sh, mixer: new THREE.AnimationMixer(model), actions: new Map()};
}
function actionFor(actor, clip) {
  if (!clip) return null;
  if (!actor.actions.has(clip.name)) {
    const act = actor.mixer.clipAction(clip); act.enabled = true; act.play(); act.weight = 0;
    actor.actions.set(clip.name, act);
  }
  return actor.actions.get(clip.name);
}
function playOnly(actor, entries) {
  const active = new Set();
  for (const [clip, weight, localTime] of entries) {
    const act = actionFor(actor, clip); if (!act) continue;
    active.add(act); act.weight = weight;
    act.time = ((localTime % clip.duration) + clip.duration) % clip.duration;
  }
  for (const act of actor.actions.values()) if (!active.has(act)) act.weight = 0;
  actor.mixer.update(0);
}
const naoki = makeActor(naokiGltf, 0.8);
naoki.model.traverse((o) => {
  if (o.isMesh && o.name !== 'NaokiMeshyBody' && !/^DonorTangan/.test(o.name)) o.visible = false;
});
const naokiClip = clipByName(naokiGltf, cfg.naoki.clip);
const cats = cfg.cats.map((c, i) => ({
  cfg: c, actor: makeActor(catGltfs[i], 0.6),
  ordinary: clipByName(animLib, c.ordinary), heboh: clipByName(animLib, c.heboh),
  chaos: clipByName(animLib, c.chaos), face: clipByName(faceLib, c.face),
}));
// Material karakter -> Lambert + cel pencil + grease-pencil (poncat)
for (const actor of [naoki, ...cats.map((c) => c.actor)]) {
  actor.model.traverse((o) => {
    if (!o.isMesh || !o.visible) return;
    const old = Array.isArray(o.material) ? o.material[0] : o.material;
    const map = old.map || old.emissiveMap || null;
    if (map) map.colorSpace = THREE.SRGBColorSpace;
    o.material = new THREE.MeshLambertMaterial({
      map, color: map ? 0xffffff : (old.color || new THREE.Color(0xffffff)),
      side: THREE.DoubleSide, transparent: !!old.transparent, opacity: old.opacity ?? 1,
    });
    o.frustumCulled = false;
    applyInk(o.material, true);
  });
}
for (const m of inkMats) applyInk(m, false);

// ---------- staging mengikuti panel storyboard ----------
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const seg = (t, a, b) => clamp01((t - a) / (b - a));
const ease = (v) => v * v * (3 - 2 * v);
const lerp = (a, b, k) => a + (b - a) * k;
// home: kucing biasa berserakan sofa/karpet/bantal (shot 1)
const HOME = {
  popo: [-2.0, .98, -2.25], cupi: [-.7, .98, -2.3], bambang: [-.05, .98, -2.25],
  belang: [-1.5, 0, -.15], bobol: [-3.75, .25, -.1], ido: [.55, 0, -1.7],
  ireng: [.15, 0, -.55], pobi: [-3.15, 0, -.5], pobo: [1.15, 0, -1.85],
  poncat: [-2.75, 0, .75], pontu: [1.35, 0, .35],
};
// layout per shot: [x,y,z,ry] khusus; sisanya arc menghadap kamera/Naoki
function layoutFor(shot, cat, i, t) {
  const id = cat.cfg.id;
  const arc = (r, cz, spread = 1) => {
    const a = (i / (cats.length - 1) - .5) * 2.05 * spread;
    return [Math.sin(a) * r, 0, cz - Math.cos(a) * r * .42, -a * .8];
  };
  switch (shot) {
    case 'ws': return [...HOME[id], (i % 3 - 1) * .5];
    case 'door': return [Math.min(HOME[id][0] - 1.2, -1.6), HOME[id][1], Math.min(HOME[id][2] - .3, -1.5), .4];
    case 'pov': return id === 'bobol' ? [1.85, .15, -.7, -.4] : arc(2.35, .95);
    case 'popo': return id === 'popo' ? [-1.15, 1.05 + Math.abs(Math.sin(t * 5)) * .38, -2.1, .15]
      : [HOME[id][0] * .85, HOME[id][1], -1.95, .3];
    case 'dutch':
      if (id === 'pobi') return [-1.7, .62, -1.05, .35];
      if (id === 'belang') return [.3, 0, .3, -.35];
      return arc(2.9, -.4, .8);
    case 'bowl':
      if (id === 'pobo') return [.85, 0, 1.3, .1];
      if (id === 'bobol') return [-3.75, .3, -.1, .5];
      return [HOME[id][0], HOME[id][1], HOME[id][2] - .5, .2];
    case 'bambang':
      if (id === 'bambang') return [-.55, 0, -.55, .25];
      if (id === 'ido') return [.75, 0, -1.55, -.3];
      if (id === 'ireng') return [1.7, 0, -2.2, -.2];
      return arc(3.1, -1.5, .75);
    case 'circle': return arc(2.15, .55, 1.05);
    case 'ecu': return arc(2.7, -.7, .9);
    case 'chaos': {
      const a = i / cats.length * Math.PI * 2 + Math.max(0, t - 20) * .5;
      const r = id === 'bobol' ? .95 : 2.0;
      return [Math.cos(a) * r - .2, id === 'bobol' ? .1 : Math.abs(Math.sin(t * 5 + i * 1.7)) * .17,
        .15 + Math.sin(a) * r * .66, Math.atan2(-Math.cos(a), -Math.sin(a))];
    }
    case 'freeze': case 'close': return [...HOME[id], (i % 3 - 1) * .5];
    default: return arc(2.4, .4);
  }
}
// shot: [t0, nama, camPos, look, fov, roll, naokiPos, naokiRy, modeKucing]
const SHOTS = [
  [0, 'ws', [.7, 1.85, 4.9], [-.45, .75, -1.5], 54, 0, [2.25, 0, -1.35], -.7, 'ordinary'],
  [3.2, 'door', [1.55, .48, .15], [3.0, 1.15, -2.6], 60, .03, [2.62, 0, -2.1], 2.5, 'ordinary'],
  [6.2, 'pov', [0, 1.12, 2.55], [0, .82, -.8], 64, 0, [0, 0, 2.95], 3.14, 'heboh'],
  [9.2, 'popo', [2.25, 1.65, 3.05], [-1.35, 1.1, -2.2], 55, 0, [1.35, 0, 1.75], -2.6, 'heboh'],
  [12.0, 'dutch', [2.0, 1.0, 2.7], [-1.0, .8, -1.15], 60, -.13, [4.4, 0, 4.1], 3.14, 'heboh'],
  [14.6, 'bowl', [.35, .95, 3.15], [.95, .72, .9], 54, .04, [-1.6, 0, 2.2], .7, 'heboh'],
  [17.0, 'bambang', [.35, .42, 2.5], [-.45, 1.0, -.9], 58, 0, [1.7, 0, 1.9], -2.4, 'heboh'],
  [19.4, 'circle', [-.2, 4.3, 4.6], [-.2, .4, -.3], 56, .05, [-.2, 0, .15], .2, 'heboh'],
  [21.6, 'ecu', [.25, 1.18, 2.05], [0, 1.02, .55], 50, 0, [0, 0, .55], .12, 'heboh'],
   [23.8, 'chaos', [-3.5, 2.5, 5.9], [-.2, .75, -.2], 58, -.06, [-.2, 0, .15], .5, 'chaos'],
  [26.2, 'freeze', [1.9, 1.5, 4.4], [1.2, 1.0, -2.2], 55, 0, [.4, 0, .3], 1.1, 'ordinary'],
  [27.6, 'close', [.65, 1.22, 3.15], [1.35, 1.05, .6], 50, 0, [1.55, 0, .95], .45, 'ordinary'],
];
function shotAt(t) {
  let idx = 0;
  SHOTS.forEach((s, i) => { if (t >= s[0]) idx = i; });
  return idx;
}
function naokiPose(t, idx) {
  const cur = SHOTS[idx], prev = SHOTS[Math.max(0, idx - 1)];
  const k = idx === 0 ? ease(seg(t, .2, 3.0)) : ease(seg(t, cur[0], cur[0] + .85));
  const from = idx === 0 ? [3.55, 0, -2.55] : prev[6];
  const x = lerp(from[0], cur[6][0], k), z = lerp(from[2], cur[6][2], k);
  let y = Math.abs(Math.sin(t * 6.4)) * .09;
  if (t > 21.6 && t < 23.8) y += Math.abs(Math.sin((t - 21.6) * 7)) * .3;
  if (t > 23.8 && t < 26.2) y += Math.abs(Math.sin(t * 6)) * .17;
  naoki.group.position.set(x, y, z);
  naoki.group.rotation.y = lerp(prev[7], cur[7], k) + (cur[1] === 'chaos' ? Math.sin(t * 2.2) * .8 : 0);
  naoki.shadow.position.set(x, .02, z);
  const s = 1 - y * .35; naoki.shadow.scale.set(s, s, 1);
  playOnly(naoki, [[naokiClip, 1, t * 1.35]]);
}
function catPose(cat, i, t, idx) {
  const cur = SHOTS[idx], prev = SHOTS[Math.max(0, idx - 1)];
  const k = idx === 0 ? 1 : ease(seg(t, cur[0] + .08, cur[0] + .95));
  const a = layoutFor(prev[1], cat, i, t), b = layoutFor(cur[1], cat, i, t);
  const hopY = Math.sin(k * Math.PI) * .32 * (cur[8] === 'ordinary' ? .25 : 1);
  const x = lerp(a[0], b[0], k), z = lerp(a[2], b[2], k);
  const y = lerp(a[1], b[1], k) + (idx ? hopY : 0);
  cat.actor.group.position.set(x, y, z);
  cat.actor.group.rotation.y = lerp(a[3], b[3], k);
  const awake = cur[8] === 'ordinary' ? 0 : 1;
  cat.actor.group.scale.set(1, lerp(.9, 1, awake), 1);
  cat.actor.shadow.position.set(x, Math.max(.02, Math.min(y, .95) + .02), z);
  const clip = cur[8] === 'ordinary' ? cat.ordinary : cur[8] === 'chaos' ? cat.chaos : cat.heboh;
  const entries = [[clip, 1, t + cat.cfg.offset]];
  if (awake && cat.face) entries.push([cat.face, .8, t * .7 + cat.cfg.offset]);
  playOnly(cat.actor, entries);
}
function cameraPose(t, idx) {
  const cur = SHOTS[idx];
  const next = SHOTS[idx + 1];
  const end = next ? next[0] : cfg.duration;
  const k = seg(t, cur[0], end);
  // dolly/pan halus dalam shot, cut antar shot seperti storyboard
  const drift = .16;
  camera.position.set(
    cur[2][0] + Math.sin(k * Math.PI) * drift,
    cur[2][1] + k * .1,
    cur[2][2] - k * .42);
  camera.fov = cur[4]; camera.updateProjectionMatrix();
  camera.lookAt(cur[3][0], cur[3][1], cur[3][2]);
  camera.rotation.z += cur[5];
}
function drawFrame(n) {
  const t = Math.min(cfg.duration, Math.max(0, (n - 1) / cfg.fps));
  inkTime.value = Math.floor(t * 15) / 15;
  const idx = shotAt(t);
  const open = 1 - ease(seg(t, 5.5, 6.2)) + ease(seg(t, 25.9, 26.6));
  doorPivot.rotation.y = Math.min(1, open) * 1.72;
  ibu.visible = t >= 26.3;
  if (ibu.visible) {
    const k = ease(seg(t, 26.3, 27.6));
    ibu.position.set(lerp(3.55, 2.95, k), 0, lerp(-2.7, .1, k));
    ibu.rotation.y = lerp(-.3, 2.65, k);
  }
  bowl.visible = t > 13.8 && t < 17.4;
  if (bowl.visible) bowl.position.y = .36 + Math.abs(Math.sin(t * 4.5)) * .09;
  fgPlant.visible = idx === 0; fgPlant.scale.setScalar(.55); fgPlant.position.set(-3.9, 2.9, 3.9);
  naokiPose(t, idx);
  cats.forEach((cat, i) => catPose(cat, i, t, idx));
  pillows.forEach((p, i) => {
    const fly = seg(t, 24 + i * .28, 24.9 + i * .28) * (1 - seg(t, 25.6 + i * .12, 26.3 + i * .12));
    const h = p.userData.home;
    p.position.set(h.x + Math.sin(i * 2.4) * fly * .9, h.y + Math.sin(fly * Math.PI) * (1 + (i % 3) * .4), h.z - fly * 1.1);
    p.rotation.set(fly * (2 + i), fly * i * 1.3, fly * 1.7);
  });
  dust.rotation.y = t * .012;
  cameraPose(t, idx);
  const cap = cfg.captions.find(([a, b]) => t >= a && t <= b);
  captionEl.textContent = cap ? cap[2] : '';
  titleEl.textContent = t < 3.0 ? 'Imajinasi Naoki' : '';
  renderer.render(scene, camera);
}
const render = episode ? await (await import('./naoki_episode.js')).direct({scene,camera,renderer,naoki,cats,naokiGltf,animLib,faceLib,playOnly,doorPivot,bowl,pillows,rug,inkTime,fgPlant}) : drawFrame;
window.drawFrame = render;
window.parkourCapture = {frameCount: cfg.frameCount, fps: cfg.fps, qaFrames: cfg.qaFrames};

const params = new URLSearchParams(location.search);
if (params.has('capture')) {
  const capVal = params.get('capture');
  const range = /^(\d+)-(\d+)$/.exec(capVal || '');
  const frames = range ? Array.from({length: +range[2] - +range[1] + 1}, (_, i) => +range[1] + i)
    : capVal === 'full' ? Array.from({length: cfg.frameCount}, (_, i) => i + 1) : cfg.qaFrames;
  (async () => {
    for (const n of frames) {
      const canvas = render(n) || renderer.domElement;
      const blob = await new Promise((r) => canvas.toBlob(r, 'image/jpeg', 0.93));
      await fetch(`/frame/${n}`, {method: 'POST', body: blob});
    }
    await fetch('/done', {method: 'POST'});
    document.title = 'CAPTURE-DONE';
  })();
} else {
  const start = performance.now();
  const loop = () => {
    const t = ((performance.now() - start) / 1000) % cfg.duration;
    render(Math.floor(t * cfg.fps) + 1);
    requestAnimationFrame(loop);
  };
  loop();
}
