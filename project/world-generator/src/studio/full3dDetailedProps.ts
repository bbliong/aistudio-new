import * as THREE from 'three';
import {
  createProceduralCanvas,
  Full3DRoomContext,
  makeCanvasTexture,
} from './full3dStorybookCore';
import {
  createArchedPanelGeometry,
  createOvalPebbleSlabGeometry,
  createPlumpCushionGeometry,
  createRolledArmrestGeometry,
  createTuftedPoufGeometry,
  createTurnedLatheGeometry,
} from './bingOrganicGeometry';

/**
 * Shared sculpted Bluey-style 3D prop builders for rich, populated interiors.
 * Every prop uses `ctx.createCelMat` (`toneMapped: false`), tracked geometries/textures
 * for leak-free disposal, warm storybook ink outlines, and bottom-center grounding.
 */

export interface StudentDeskPalette {
  woodMat: THREE.Material;
  woodDarkMat: THREE.Material;
  chairMat: THREE.Material;
  trimCreamMat: THREE.Material;
  accentMats: THREE.Material[];
  inkHex: number;
}

/**
 * Builds a richly detailed student desk + tucked chair + hanging school backpack +
 * varied desktop learning supplies (open notebook, stacked textbooks, pencil cup,
 * water bottle or crayon box, ruler). Faces `-Z` (North toward chalkboard) by default.
 */
export function buildDetailedStudentDeskSet(
  ctx: Full3DRoomContext,
  parent: THREE.Object3D,
  opts: {
    name: string;
    x: number;
    z: number;
    variant: number;
    palette: StudentDeskPalette;
    rotY?: number;
    withBackpack?: boolean;
  },
): THREE.Group {
  const {x, z, variant, palette, rotY = 0, withBackpack = true} = opts;
  const {woodMat, woodDarkMat, chairMat, trimCreamMat, accentMats, inkHex} = palette;
  const g = new THREE.Group();
  g.name = opts.name;
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  parent.add(g);

  const pickAccent = (offset: number) => accentMats[(variant + offset) % accentMats.length];

  // Ground contact shadows under desk & tucked chair
  ctx.addSoftShadowDisc(g, 0, 0.14, 0.72, 0.62);

  // ---- SCULPTED WOODEN STUDENT DESK ----
  // Beveled honey-oak desktop
  ctx.addRoundedBox(g, 1.08, 0.07, 0.62, 0.03, woodMat, 0, 0.70, 0, inkHex);
  // Recessed open under-desk book cubby box (3 walls + bottom shelf)
  ctx.addBox(g, 0.94, 0.04, 0.50, woodDarkMat, 0, 0.54, 0, inkHex);
  ctx.addBox(g, 0.05, 0.14, 0.50, woodDarkMat, -0.45, 0.61, 0, inkHex);
  ctx.addBox(g, 0.05, 0.14, 0.50, woodDarkMat, 0.45, 0.61, 0, inkHex);
  ctx.addBox(g, 0.94, 0.14, 0.05, woodDarkMat, 0, 0.61, -0.23, inkHex);

  // Textbooks & folder peeking out inside the under-desk cubby
  ctx.addBox(g, 0.34, 0.045, 0.28, pickAccent(2), -0.20, 0.585, 0.04, inkHex);
  ctx.addBox(g, 0.30, 0.04, 0.26, pickAccent(4), 0.18, 0.58, 0.06, inkHex);

  // 4 tapered wooden legs with protective glides + side stretchers
  for (const [lx, lz] of [
    [-0.46, -0.24],
    [0.46, -0.24],
    [-0.46, 0.24],
    [0.46, 0.24],
  ]) {
    ctx.addCyl(g, 0.032, 0.025, 0.68, 10, woodMat, lx, 0.34, lz, inkHex);
    ctx.addCyl(g, 0.03, 0.03, 0.035, 10, trimCreamMat, lx, 0.018, lz, null);
  }
  ctx.addCyl(g, 0.018, 0.018, 0.48, 8, woodDarkMat, -0.46, 0.18, 0, null).rotation.x = Math.PI / 2;
  ctx.addCyl(g, 0.018, 0.018, 0.48, 8, woodDarkMat, 0.46, 0.18, 0, null).rotation.x = Math.PI / 2;

  // ---- DESKTOP LEARNING SUPPLIES (VARIED PER STUDENT) ----
  // 1. Open illustrated workbook (pastel cover + twin slightly angled white pages)
  const bookX = -0.18 + (variant % 2) * 0.06;
  const bookYaw = ((variant % 3) - 1) * 0.08;
  const openBook = new THREE.Group();
  openBook.position.set(bookX, 0.742, 0.02);
  openBook.rotation.y = bookYaw;
  g.add(openBook);
  ctx.addBox(openBook, 0.38, 0.018, 0.26, pickAccent(0), 0, 0.009, 0, inkHex);
  const leftPage = ctx.addBox(openBook, 0.175, 0.016, 0.23, trimCreamMat, -0.092, 0.022, 0, 0xb8a288);
  leftPage.rotation.z = -0.06;
  const rightPage = ctx.addBox(openBook, 0.175, 0.016, 0.23, trimCreamMat, 0.092, 0.022, 0, 0xb8a288);
  rightPage.rotation.z = 0.06;
  // Tiny pencil resting diagonally beside notebook
  const flatPencil = ctx.addCyl(openBook, 0.01, 0.01, 0.19, 6, pickAccent(3), 0.22, 0.015, 0.04, inkHex);
  flatPencil.rotation.z = Math.PI / 2;
  flatPencil.rotation.y = 0.38;

  // 2. Stacked textbooks on top-left corner
  const stackX = variant % 2 === 0 ? -0.37 : 0.33;
  ctx.addRoundedBox(g, 0.24, 0.042, 0.18, 0.01, pickAccent(1), stackX, 0.758, -0.17, inkHex);
  const topBook = ctx.addRoundedBox(g, 0.21, 0.036, 0.16, 0.01, pickAccent(5), stackX + 0.01, 0.796, -0.17, inkHex);
  topBook.rotation.y = 0.14;

  // 3. Pencil cup with colorful pencils & wooden ruler
  const cupX = variant % 2 === 0 ? 0.34 : -0.35;
  ctx.addCyl(g, 0.052, 0.044, 0.12, 12, pickAccent(2), cupX, 0.795, -0.16, inkHex);
  for (let p = 0; p < 3; p++) {
    const px = cupX + (p - 1) * 0.022;
    const pen = ctx.addCyl(g, 0.009, 0.009, 0.19, 6, pickAccent(p + 1), px, 0.86, -0.16 + (p % 2) * 0.014, null);
    pen.rotation.z = (p - 1) * 0.18;
  }

  // 4. Water bottle OR pastel crayon box on opposite front corner
  if (variant % 2 === 0) {
    // Student water bottle with cap
    ctx.addCyl(g, 0.044, 0.044, 0.17, 12, pickAccent(4), 0.42, 0.82, 0.12, inkHex);
    ctx.addCyl(g, 0.03, 0.038, 0.04, 12, trimCreamMat, 0.42, 0.92, 0.12, inkHex);
    ctx.addCyl(g, 0.008, 0.008, 0.05, 6, pickAccent(0), 0.43, 0.955, 0.12, null).rotation.z = -0.35;
  } else {
    // Colorful pastel crayon box + eraser
    ctx.addBox(g, 0.16, 0.045, 0.11, pickAccent(3), -0.36, 0.758, 0.14, inkHex);
    for (let c = 0; c < 4; c++) {
      ctx.addCyl(g, 0.008, 0.008, 0.07, 6, pickAccent(c), -0.405 + c * 0.03, 0.785, 0.12, null).rotation.x = 0.25;
    }
    ctx.addBox(g, 0.065, 0.022, 0.038, pickAccent(0), 0.18, 0.746, 0.18, inkHex);
  }

  // ---- SCULPTED STUDENT CHAIR TUCKED AT DESK ----
  const chair = new THREE.Group();
  chair.position.set(0, 0, 0.48);
  chair.rotation.y = ((variant % 3) - 1) * 0.07;
  g.add(chair);

  // Plump rounded seat + arched contoured backrest
  ctx.addOrganicMesh(
    chair,
    createPlumpCushionGeometry(0.46, 0.075, 0.42, {puff: 0.12, roundness: 2.6, segs: [8, 5, 6]}),
    chairMat,
    0,
    0.42,
    0,
    inkHex,
  );
  const back = ctx.addOrganicMesh(
    chair,
    createPlumpCushionGeometry(0.46, 0.34, 0.07, {puff: 0.10, crownArch: 0.045, roundness: 2.5, segs: [8, 6, 5]}),
    chairMat,
    0,
    0.72,
    0.19,
    inkHex,
  );
  back.rotation.x = -0.08;
  // Twin vertical backrest support rails
  for (const rx of [-0.15, 0.15]) {
    ctx.addCyl(chair, 0.018, 0.018, 0.30, 8, woodMat, rx, 0.56, 0.18, inkHex);
  }
  // 4 tapered chair legs
  for (const [cx, cz] of [
    [-0.18, -0.16],
    [0.18, -0.16],
    [-0.18, 0.16],
    [0.18, 0.16],
  ]) {
    ctx.addCyl(chair, 0.022, 0.018, 0.40, 8, woodMat, cx, 0.20, cz, inkHex);
  }

  // Optional Plump Sewn 3D School Backpack hanging cheerfully on chair backrest!
  if (withBackpack) {
    const packMat = pickAccent(3);
    const pocketMat = pickAccent(5);
    const bp = new THREE.Group();
    bp.position.set(0, 0.56, 0.29);
    bp.rotation.x = 0.06;
    chair.add(bp);
    ctx.addOrganicMesh(
      bp,
      createPlumpCushionGeometry(0.34, 0.40, 0.16, {puff: 0.15, crownArch: 0.04, roundness: 2.35, segs: [8, 6, 6]}),
      packMat,
      0,
      0,
      0,
      inkHex,
    );
    ctx.addOrganicMesh(
      bp,
      createPlumpCushionGeometry(0.26, 0.16, 0.065, {puff: 0.14, roundness: 2.4, segs: [6, 5, 5]}),
      pocketMat,
      0,
      -0.08,
      0.085,
      inkHex,
    );
    // Top flap + zipper clasp + hang loop
    ctx.addBox(bp, 0.24, 0.022, 0.02, trimCreamMat, 0, 0.02, 0.095, null);
    ctx.addTorus(bp, 0.055, 0.015, 8, 16, trimCreamMat, 0, 0.23, -0.02, inkHex);
  }

  return g;
}

/**
 * Builds the Teacher's Desk & Chair + 3D World Globe, shiny red apple, stacked books,
 * brass desk bell, warm glowing desk lamp, lesson planner, and slatted wastebasket.
 */
export function buildDetailedTeacherDeskSet(
  ctx: Full3DRoomContext,
  parent: THREE.Object3D,
  opts: {
    name: string;
    x: number;
    z: number;
    rotY?: number;
    maxAnisotropy?: number;
    woodMat: THREE.Material;
    woodDarkMat: THREE.Material;
    trimCreamMat: THREE.Material;
    chairMat: THREE.Material;
    accentMats: THREE.Material[];
    inkHex: number;
  },
): THREE.Group {
  const {x, z, rotY = 0, maxAnisotropy = 4, woodMat, woodDarkMat, trimCreamMat, chairMat, accentMats, inkHex} = opts;
  const g = new THREE.Group();
  g.name = opts.name;
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  parent.add(g);

  const brassMat = ctx.createCelMat({colorHex: 0xf4cc68, shadowTintHex: 0xc89a3a, flatness: 0.78});
  const appleRedMat = ctx.createCelMat({colorHex: 0xee5f58, shadowTintHex: 0xc43c38, flatness: 0.78});
  const leafGreenMat = ctx.createCelMat({colorHex: 0x8ad078, shadowTintHex: 0x62a854, flatness: 0.82});
  const lampShadeMat = ctx.createCelMat({
    colorHex: 0xfff2be,
    shadowTintHex: 0xe6d08a,
    flatness: 0.88,
    emissiveBoost: 0.22,
  });
  ctx.registerEmissiveLampMat(lampShadeMat, 0.18, 0.86);

  ctx.addSoftShadowDisc(g, 0, 0, 1.05, 0.72);

  // Sculpted Teacher's Desk (facing +Z toward students!)
  ctx.addRoundedBox(g, 1.62, 0.09, 0.84, 0.03, woodMat, 0, 0.78, 0, inkHex);
  // Front modesty panel
  ctx.addBox(g, 1.48, 0.56, 0.06, woodDarkMat, 0, 0.45, 0.36, inkHex);
  // Left side legs
  ctx.addCyl(g, 0.04, 0.034, 0.74, 10, woodMat, -0.72, 0.37, -0.34, inkHex);
  ctx.addCyl(g, 0.04, 0.034, 0.74, 10, woodMat, -0.72, 0.37, 0.34, inkHex);
  // Right 3-drawer pedestal cabinet with brass knobs
  ctx.addRoundedBox(g, 0.52, 0.70, 0.76, 0.03, woodMat, 0.50, 0.37, 0, inkHex);
  for (let d = 0; d < 3; d++) {
    const dy = 0.16 + d * 0.21;
    ctx.addBox(g, 0.44, 0.16, 0.04, woodDarkMat, 0.50, dy, -0.38, inkHex);
    ctx.addSphere(g, 0.025, brassMat, 0.50, dy, -0.41, inkHex);
  }

  // ---- 3D CLASSROOM WORLD GLOBE ON BRASS MERIDIAN ----
  const globeGroup = new THREE.Group();
  globeGroup.name = 'school_teacher_globe';
  globeGroup.position.set(-0.56, 0.825, 0.16);
  g.add(globeGroup);
  ctx.addCyl(globeGroup, 0.10, 0.13, 0.05, 14, brassMat, 0, 0.025, 0, inkHex);
  ctx.addCyl(globeGroup, 0.022, 0.028, 0.12, 8, brassMat, 0, 0.10, 0, inkHex);
  const meridian = new THREE.Mesh(
    ctx.trackGeo(new THREE.TorusGeometry(0.18, 0.016, 8, 20, Math.PI * 1.15)),
    brassMat,
  );
  meridian.position.set(0, 0.30, 0);
  meridian.rotation.z = -0.35;
  globeGroup.add(meridian);
  const globeCanvas = createProceduralCanvas(256, 128);
  const gCtx = globeCanvas?.getContext('2d');
  if (gCtx) {
    gCtx.fillStyle = '#84caec';
    gCtx.fillRect(0, 0, 256, 128);
    gCtx.fillStyle = '#98d284';
    gCtx.beginPath();
    gCtx.ellipse(72, 50, 48, 30, 0.3, 0, Math.PI * 2);
    gCtx.ellipse(174, 46, 54, 34, -0.2, 0, Math.PI * 2);
    gCtx.ellipse(138, 92, 38, 22, 0.1, 0, Math.PI * 2);
    gCtx.fill();
  }
  const globeTex = ctx.trackTex(makeCanvasTexture(globeCanvas, {srgb: true, anisotropy: maxAnisotropy}));
  const globeSphere = new THREE.Mesh(
    ctx.trackGeo(new THREE.SphereGeometry(0.15, 16, 12)),
    ctx.createCelMat({colorHex: 0xffffff, map: globeTex, flatness: 0.86}),
  );
  globeSphere.position.set(0, 0.30, 0);
  ctx.addBackSideOutline(globeSphere, 0x4c7a98, 1.045);
  globeGroup.add(globeSphere);

  // ---- STACKED TEXTBOOKS + SHINY RED APPLE ----
  ctx.addRoundedBox(g, 0.32, 0.055, 0.24, 0.012, accentMats[0], -0.14, 0.85, 0.16, inkHex);
  ctx.addRoundedBox(g, 0.29, 0.05, 0.22, 0.012, accentMats[1], -0.13, 0.90, 0.16, inkHex).rotation.y = 0.12;
  ctx.addRoundedBox(g, 0.26, 0.045, 0.20, 0.012, accentMats[2], -0.14, 0.945, 0.16, inkHex).rotation.y = -0.08;
  // Shiny red apple on top of books
  ctx.addSphere(g, 0.062, appleRedMat, -0.13, 1.02, 0.16, 0x7c2a28, [1.05, 0.95, 1.05]);
  ctx.addCyl(g, 0.008, 0.01, 0.04, 6, woodDarkMat, -0.13, 1.08, 0.16, null);
  ctx.addSphere(g, 0.026, leafGreenMat, -0.105, 1.085, 0.16, null, [1.4, 0.55, 0.7]);

  // ---- OPEN LESSON PLANNER + BRASS BELL + DESK LAMP ----
  ctx.addBox(g, 0.44, 0.024, 0.30, accentMats[4 % accentMats.length], 0.02, 0.835, -0.18, inkHex);
  ctx.addBox(g, 0.40, 0.026, 0.27, trimCreamMat, 0.02, 0.845, -0.18, 0xb8a288);
  // Brass desk bell
  ctx.addCyl(g, 0.065, 0.072, 0.02, 14, woodDarkMat, 0.32, 0.835, 0.20, inkHex);
  ctx.addSphere(g, 0.058, brassMat, 0.32, 0.85, 0.20, inkHex, [1, 0.72, 1]);
  ctx.addCyl(g, 0.014, 0.014, 0.025, 8, brassMat, 0.32, 0.905, 0.20, null);
  // Warm Turned Ceramic Gourd Teacher's Desk Lamp
  ctx.addOrganicMesh(
    g,
    createTurnedLatheGeometry('lampGourd', 0.34, 0.11, 14),
    brassMat,
    0.56,
    0.82,
    0.18,
    inkHex,
  );
  ctx.addOrganicMesh(
    g,
    createTurnedLatheGeometry('pleatedShade', 0.24, 0.20, 16),
    lampShadeMat,
    0.56,
    1.13,
    0.18,
    inkHex,
  );
  // Teacher pencil cup
  ctx.addCyl(g, 0.055, 0.048, 0.13, 12, accentMats[3 % accentMats.length], 0.52, 0.89, -0.14, inkHex);
  for (let i = 0; i < 3; i++) {
    ctx.addCyl(g, 0.01, 0.01, 0.21, 6, accentMats[i % accentMats.length], 0.50 + i * 0.02, 0.96, -0.14, null);
  }

  // ---- PLUMP CUSHIONED TEACHER CHAIR BEHIND DESK ----
  const tChair = new THREE.Group();
  tChair.position.set(-0.08, 0, -0.62);
  tChair.rotation.y = 0.14;
  g.add(tChair);
  ctx.addOrganicMesh(
    tChair,
    createPlumpCushionGeometry(0.54, 0.10, 0.50, {puff: 0.13, roundness: 2.5, segs: [8, 5, 6]}),
    chairMat,
    0,
    0.46,
    0,
    inkHex,
  );
  ctx.addOrganicMesh(
    tChair,
    createPlumpCushionGeometry(0.54, 0.48, 0.10, {puff: 0.12, crownArch: 0.06, roundness: 2.45, segs: [8, 6, 5]}),
    chairMat,
    0,
    0.78,
    -0.22,
    inkHex,
  );
  for (const [cx, cz] of [
    [-0.22, -0.20],
    [0.22, -0.20],
    [-0.22, 0.20],
    [0.22, 0.20],
  ]) {
    ctx.addOrganicMesh(tChair, createTurnedLatheGeometry('taperLeg', 0.44, 0.032, 10), woodMat, cx, 0, cz, inkHex);
  }

  // ---- CLASSROOM WASTEBASKET WITH CRUMPLED PAPER BALLS ----
  const binX = 0.98;
  ctx.addCyl(g, 0.18, 0.13, 0.36, 14, accentMats[1 % accentMats.length], binX, 0.18, 0.08, inkHex);
  ctx.addSphere(g, 0.055, trimCreamMat, binX - 0.03, 0.36, 0.07, 0xb8a288);
  ctx.addSphere(g, 0.048, trimCreamMat, binX + 0.05, 0.34, 0.11, 0xb8a288);

  return g;
}

/**
 * Builds an A-frame wooden Classroom Art Easel with a bright Bluey-style kid's painting,
 * paint tray, colorful paint pots, and brushes.
 */
export function buildClassroomArtEasel(
  ctx: Full3DRoomContext,
  parent: THREE.Object3D,
  opts: {
    name: string;
    x: number;
    z: number;
    rotY?: number;
    maxAnisotropy?: number;
    woodMat: THREE.Material;
    accentMats: THREE.Material[];
    inkHex: number;
  },
): THREE.Group {
  const {x, z, rotY = 0, maxAnisotropy = 4, woodMat, accentMats, inkHex} = opts;
  const g = new THREE.Group();
  g.name = opts.name;
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  parent.add(g);

  ctx.addSoftShadowDisc(g, 0, 0, 0.56, 0.48);

  // Smooth turned wooden A-frame easel legs
  const legL = ctx.addCyl(g, 0.026, 0.034, 1.72, 10, woodMat, -0.34, 0.82, 0.04, inkHex);
  legL.rotation.z = -0.14;
  legL.rotation.x = -0.12;
  const legR = ctx.addCyl(g, 0.026, 0.034, 1.72, 10, woodMat, 0.34, 0.82, 0.04, inkHex);
  legR.rotation.z = 0.14;
  legR.rotation.x = -0.12;
  const rearLeg = ctx.addCyl(g, 0.026, 0.034, 1.62, 10, woodMat, 0, 0.78, -0.34, inkHex);
  rearLeg.rotation.x = 0.26;
  // Paint ledge shelf
  ctx.addRoundedBox(g, 0.88, 0.06, 0.18, 0.02, woodMat, 0, 0.82, 0.12, inkHex);

  // Hand-painted storybook kids artwork canvas!
  const canvas = createProceduralCanvas(256, 256);
  const c = canvas?.getContext('2d');
  if (c) {
    c.fillStyle = '#d4f0ff';
    c.fillRect(0, 0, 256, 256);
    c.fillStyle = '#b4dc86';
    c.fillRect(0, 174, 256, 82);
    // Bright yellow sun
    c.fillStyle = '#ffe066';
    c.beginPath();
    c.arc(54, 54, 28, 0, Math.PI * 2);
    c.fill();
    // Cute rainbow arc
    const arcs = [
      {r: 92, col: '#f48c84'},
      {r: 78, col: '#fde074'},
      {r: 64, col: '#92d8b4'},
      {r: 50, col: '#8ac4ee'},
    ];
    for (const a of arcs) {
      c.strokeStyle = a.col;
      c.lineWidth = 12;
      c.beginPath();
      c.arc(154, 178, a.r, Math.PI, Math.PI * 2);
      c.stroke();
    }
    // Cute cottage
    c.fillStyle = '#fff5d8';
    c.fillRect(86, 126, 78, 60);
    c.fillStyle = '#ee8674';
    c.beginPath();
    c.moveTo(74, 128);
    c.lineTo(125, 86);
    c.lineTo(176, 128);
    c.closePath();
    c.fill();
    c.fillStyle = '#92b8d6';
    c.fillRect(114, 150, 22, 36);
  }
  const artTex = ctx.trackTex(makeCanvasTexture(canvas, {srgb: true, anisotropy: maxAnisotropy}));
  const frameGroup = new THREE.Group();
  frameGroup.position.set(0, 1.24, 0.04);
  frameGroup.rotation.x = -0.12;
  g.add(frameGroup);
  ctx.addBox(frameGroup, 0.82, 0.78, 0.05, woodMat, 0, 0, 0, inkHex);
  const artMesh = new THREE.Mesh(
    ctx.trackGeo(new THREE.PlaneGeometry(0.72, 0.68)),
    ctx.createCelMat({colorHex: 0xffffff, map: artTex, flatness: 0.92}),
  );
  artMesh.position.z = 0.03;
  frameGroup.add(artMesh);

  // 3 colorful paint pots + brush on tray
  for (let i = 0; i < 3; i++) {
    const px = -0.26 + i * 0.24;
    ctx.addCyl(g, 0.042, 0.038, 0.085, 10, accentMats[i % accentMats.length], px, 0.89, 0.14, inkHex);
    const brush = ctx.addCyl(g, 0.008, 0.008, 0.18, 6, woodMat, px + 0.015, 0.96, 0.14, null);
    brush.rotation.z = -0.28;
  }

  return g;
}

/**
 * Builds a low kids' Classroom Bookshelf & Reading Corner (concentric rug, stocked bookcase,
 * plush floor cushions, and tiny storybook stack).
 */
export function buildClassroomReadingNook(
  ctx: Full3DRoomContext,
  parent: THREE.Object3D,
  opts: {
    name: string;
    x: number;
    z: number;
    rotY?: number;
    woodMat: THREE.Material;
    woodDarkMat: THREE.Material;
    accentMats: THREE.Material[];
    inkHex: number;
  },
): THREE.Group {
  const {x, z, rotY = 0, woodMat, woodDarkMat, accentMats, inkHex} = opts;
  const g = new THREE.Group();
  g.name = opts.name;
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  parent.add(g);

  // Colorful concentric pastel reading rug (y >= 0.022)
  ctx.addCyl(g, 1.05, 1.05, 0.016, 24, accentMats[1 % accentMats.length], 0, 0.022, 0.28, inkHex);
  ctx.addCyl(g, 0.74, 0.74, 0.018, 22, accentMats[2 % accentMats.length], 0, 0.025, 0.28, null);

  // Low 3-tier oak storybook shelf backed near corner
  const shelf = new THREE.Group();
  shelf.position.set(0, 0, -0.58);
  g.add(shelf);
  ctx.addRoundedBox(shelf, 1.48, 1.06, 0.36, 0.025, woodMat, 0, 0.53, 0, inkHex);
  ctx.addBox(shelf, 1.38, 0.94, 0.04, woodDarkMat, 0, 0.53, -0.14, null);
  for (const sy of [0.16, 0.50, 0.84]) {
    ctx.addBox(shelf, 1.38, 0.04, 0.32, woodMat, 0, sy, 0.01, inkHex);
  }
  // 14 colorful upright & leaning books packed across 2 tiers!
  for (let tier = 0; tier < 2; tier++) {
    const baseY = tier === 0 ? 0.18 : 0.52;
    for (let b = 0; b < 7; b++) {
      const bw = 0.075 + (b % 2) * 0.02;
      const bh = 0.22 + (b % 3) * 0.03;
      const bx = -0.54 + b * 0.175;
      const book = ctx.addBox(
        shelf,
        bw,
        bh,
        0.22,
        accentMats[(tier * 3 + b) % accentMats.length],
        bx,
        baseY + bh * 0.5,
        0.04,
        inkHex,
      );
      if (b === 6) book.rotation.z = 0.22;
    }
  }
  // Cute plush bear & stacked alphabet blocks on top of shelf
  const bearMat = ctx.createCelMat({colorHex: 0xd9a06c, shadowTintHex: 0xb67c4c, flatness: 0.82});
  ctx.addSphere(shelf, 0.11, bearMat, -0.38, 1.16, 0.02, inkHex, [1, 1.1, 0.9]);
  ctx.addSphere(shelf, 0.085, bearMat, -0.38, 1.30, 0.02, inkHex);
  ctx.addSphere(shelf, 0.032, bearMat, -0.45, 1.37, 0.02, inkHex);
  ctx.addSphere(shelf, 0.032, bearMat, -0.31, 1.37, 0.02, inkHex);
  // Alphabet building blocks
  ctx.addBox(shelf, 0.13, 0.13, 0.13, accentMats[0], 0.28, 1.13, 0.04, inkHex);
  ctx.addBox(shelf, 0.13, 0.13, 0.13, accentMats[2], 0.43, 1.13, 0.04, inkHex);
  ctx.addBox(shelf, 0.13, 0.13, 0.13, accentMats[4 % accentMats.length], 0.35, 1.26, 0.04, inkHex).rotation.y = 0.2;

  // 2 Knitted Tufted Pastel Floor Reading Poufs on the rug!
  ctx.addOrganicMesh(g, createTuftedPoufGeometry(0.37, 0.28, 12), accentMats[0], -0.42, 0.025, 0.38, inkHex);
  ctx.addOrganicMesh(g, createTuftedPoufGeometry(0.35, 0.27, 12), accentMats[3 % accentMats.length], 0.38, 0.025, 0.46, inkHex);

  return g;
}

/**
 * Builds a hanging sculpted storybook Ceiling Pendant Lamp (ceiling mount, drop rod,
 * lathed pastel dome shade, warm emissive bulb synced with Time-of-Day).
 */
export function buildCeilingPendantLamp(
  ctx: Full3DRoomContext,
  parent: THREE.Object3D,
  opts: {
    x: number;
    ceilingY: number;
    z: number;
    dropLength?: number;
    shadeMat: THREE.Material;
    rodMat: THREE.Material;
    bulbMat: THREE.Material;
    inkHex: number;
  },
): THREE.Group {
  const {x, ceilingY, z, dropLength = 0.68, shadeMat, rodMat, bulbMat, inkHex} = opts;
  const g = new THREE.Group();
  g.position.set(x, ceilingY, z);
  parent.add(g);

  ctx.addCyl(g, 0.12, 0.10, 0.05, 14, rodMat, 0, -0.025, 0, inkHex);
  ctx.addCyl(g, 0.02, 0.02, dropLength, 8, rodMat, 0, -dropLength * 0.5, 0, null);
  ctx.addLathe(
    g,
    [
      [0.34, 0.0],
      [0.30, 0.09],
      [0.20, 0.20],
      [0.09, 0.28],
      [0.0, 0.30],
    ],
    16,
    shadeMat,
    0,
    -dropLength - 0.24,
    0,
    inkHex,
  );
  ctx.addSphere(g, 0.15, bulbMat, 0, -dropLength - 0.24, 0, null);
  return g;
}

/**
 * Builds an illustrated educational wall chart (Numbers/Shapes, Solar System, or Pediatric Height Chart).
 */
export function buildEducationalWallPoster(
  ctx: Full3DRoomContext,
  parent: THREE.Object3D,
  opts: {
    name: string;
    x: number;
    y: number;
    z: number;
    width: number;
    height: number;
    rotY?: number;
    kind: 'numbers' | 'solar' | 'height_chart';
    frameMat: THREE.Material;
    inkHex: number;
    maxAnisotropy?: number;
  },
): THREE.Group {
  const {x, y, z, width, height, rotY = 0, kind, frameMat, inkHex, maxAnisotropy = 4} = opts;
  const g = new THREE.Group();
  g.name = opts.name;
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  parent.add(g);

  const canvas = createProceduralCanvas(256, 360);
  const c = canvas?.getContext('2d');
  if (c) {
    if (kind === 'numbers') {
      c.fillStyle = '#fff9e6';
      c.fillRect(0, 0, 256, 360);
      c.fillStyle = '#7eb8c4';
      c.fillRect(0, 0, 256, 56);
      c.fillStyle = '#ffffff';
      c.font = 'bold 28px "Nunito", sans-serif';
      c.textAlign = 'center';
      c.fillText('1 2 3 BELAJAR', 128, 38);
      const cols = ['#f28d78', '#f6db74', '#90cc7e', '#86b8e4', '#e88ca2', '#b49ce4'];
      for (let i = 0; i < 6; i++) {
        const cx = (i % 2) * 116 + 70;
        const cy = Math.floor(i / 2) * 92 + 106;
        c.fillStyle = cols[i];
        c.beginPath();
        c.arc(cx, cy, 34, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = '#ffffff';
        c.font = 'bold 34px "Nunito", sans-serif';
        c.fillText(String(i + 1), cx, cy + 12);
      }
    } else if (kind === 'solar') {
      c.fillStyle = '#3f5678';
      c.fillRect(0, 0, 256, 360);
      c.fillStyle = '#ffe278';
      c.beginPath();
      c.arc(128, 72, 34, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = 'rgba(255,255,255,0.3)';
      c.lineWidth = 2;
      for (const r of [72, 118, 166, 214]) {
        c.beginPath();
        c.arc(128, 72, r, 0.25, Math.PI - 0.25);
        c.stroke();
      }
      const planets = [
        [72, 132, 14, '#f49a7e'],
        [182, 166, 18, '#7cc6e8'],
        [98, 224, 22, '#f6c878'],
        [168, 282, 16, '#b8a2ea'],
      ] as const;
      for (const [px, py, pr, col] of planets) {
        c.fillStyle = col;
        c.beginPath();
        c.arc(px, py, pr, 0, Math.PI * 2);
        c.fill();
      }
    } else {
      // Pediatric giraffe growth height chart
      c.fillStyle = '#fef6de';
      c.fillRect(0, 0, 256, 360);
      c.fillStyle = '#f6c968';
      c.fillRect(104, 70, 48, 270);
      c.beginPath();
      c.arc(128, 66, 34, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#d48646';
      for (let s = 0; s < 6; s++) {
        c.beginPath();
        c.arc(118 + (s % 2) * 20, 118 + s * 38, 10, 0, Math.PI * 2);
        c.fill();
      }
      c.strokeStyle = '#6c9c8e';
      c.lineWidth = 4;
      for (let tick = 0; tick < 12; tick++) {
        const ty = 40 + tick * 26;
        c.beginPath();
        c.moveTo(24, ty);
        c.lineTo(tick % 2 === 0 ? 68 : 48, ty);
        c.stroke();
      }
    }
  }
  const tex = ctx.trackTex(makeCanvasTexture(canvas, {srgb: true, anisotropy: maxAnisotropy}));
  ctx.addBox(g, width + 0.1, height + 0.1, 0.06, frameMat, 0, 0, 0, inkHex);
  const face = new THREE.Mesh(
    ctx.trackGeo(new THREE.PlaneGeometry(width, height)),
    ctx.createCelMat({colorHex: 0xffffff, map: tex, flatness: 0.92}),
  );
  face.position.z = 0.036;
  g.add(face);
  return g;
}

/**
 * Builds a plush sculpted retro Velvet Cinema Armchair with brass cupholder and optional
 * popcorn bucket or pastel soda cup resting on the armrest! Faces `-Z` (toward screen).
 */
export function buildDetailedCinemaArmchair(
  ctx: Full3DRoomContext,
  parent: THREE.Object3D,
  opts: {
    name: string;
    x: number;
    y?: number;
    z: number;
    velvetMat: THREE.Material;
    woodMat: THREE.Material;
    goldMat: THREE.Material;
    popcornMat: THREE.Material;
    creamMat: THREE.Material;
    inkHex: number;
    snack?: 'popcorn' | 'soda' | 'none';
  },
): THREE.Group {
  const {x, y = 0, z, velvetMat, woodMat, goldMat, popcornMat, creamMat, inkHex, snack = 'none'} = opts;
  const g = new THREE.Group();
  g.name = opts.name;
  g.position.set(x, y, z);
  parent.add(g);

  ctx.addSoftShadowDisc(g, 0, 0, 0.52, 0.44);
  // Plump velvet seat cushion + arched tufted velvet backrest + rolled headrest bolster
  ctx.addOrganicMesh(
    g,
    createPlumpCushionGeometry(0.84, 0.25, 0.68, {puff: 0.16, roundness: 2.35, segs: [8, 6, 6]}),
    velvetMat,
    0,
    0.36,
    0,
    inkHex,
  );
  ctx.addOrganicMesh(
    g,
    createPlumpCushionGeometry(0.84, 0.78, 0.24, {puff: 0.15, crownArch: 0.07, tuftCount: 2, tuftDepth: 0.032, roundness: 2.4, segs: [10, 6, 6]}),
    velvetMat,
    0,
    0.76,
    0.28,
    inkHex,
  );
  ctx.addCyl(g, 0.11, 0.11, 0.76, 14, velvetMat, 0, 1.18, 0.26, inkHex).rotation.z = Math.PI / 2;
  // Twin scrolled rolled club armrests over wooden stanchions
  for (const side of [-0.43, 0.43]) {
    ctx.addRoundedBox(g, 0.12, 0.44, 0.68, 0.05, woodMat, side, 0.24, 0.02, inkHex);
    ctx.addOrganicMesh(
      g,
      createRolledArmrestGeometry(0.088, 0.74, 0.36, [8, 8, 8]),
      velvetMat,
      side,
      0.56,
      0.02,
      inkHex,
    );
  }
  // Brass cupholder on right armrest
  ctx.addCyl(g, 0.052, 0.046, 0.05, 12, goldMat, 0.43, 0.72, -0.22, inkHex);

  if (snack === 'popcorn') {
    ctx.addCyl(g, 0.075, 0.056, 0.16, 12, popcornMat, 0.43, 0.82, -0.22, inkHex);
    ctx.addSphere(g, 0.078, goldMat, 0.43, 0.92, -0.22, null, [1.0, 0.75, 1.0]);
  } else if (snack === 'soda') {
    ctx.addCyl(g, 0.048, 0.036, 0.16, 10, creamMat, 0.43, 0.81, -0.22, inkHex);
    ctx.addCyl(g, 0.052, 0.052, 0.022, 10, popcornMat, 0.43, 0.895, -0.22, inkHex);
    ctx.addCyl(g, 0.007, 0.007, 0.08, 6, goldMat, 0.44, 0.94, -0.22, null).rotation.z = -0.2;
  }

  return g;
}

/**
 * Builds a pastel Ice Cream Parlor bistro table + 2 sculpted chairs + turned sundae glasses,
 * waffle cones, milkshake with curved straw, napkin holder & mini daisy vase!
 */
export function buildParlorTableWithTreats(
  ctx: Full3DRoomContext,
  parent: THREE.Object3D,
  opts: {
    name: string;
    x: number;
    z: number;
    chairMat: THREE.Material;
    mintMat: THREE.Material;
    pinkMat: THREE.Material;
    creamMat: THREE.Material;
    woodMat: THREE.Material;
    inkHex: number;
    variant: number;
  },
): THREE.Group {
  const {x, z, chairMat, mintMat, pinkMat, creamMat, woodMat, inkHex, variant} = opts;
  const g = new THREE.Group();
  g.name = opts.name;
  g.position.set(x, 0, z);
  parent.add(g);

  const cherryMat = ctx.createCelMat({colorHex: 0xee625e, shadowTintHex: 0xc23e3e, flatness: 0.78});
  const scoopYellowMat = ctx.createCelMat({colorHex: 0xfde286, shadowTintHex: 0xdec060, flatness: 0.86});

  ctx.addSoftShadowDisc(g, 0, 0, 0.84, 0.76);
  // Turned pedestal + round marble-cream tabletop
  ctx.addLathe(
    g,
    [
      [0.0, 0.0],
      [0.28, 0.0],
      [0.20, 0.06],
      [0.065, 0.16],
      [0.055, 0.74],
    ],
    14,
    mintMat,
    0,
    0,
    0,
    inkHex,
  );
  // Bullnosed organic pebble cream tabletop
  ctx.addOrganicMesh(
    g,
    createOvalPebbleSlabGeometry(0.51, 0.51, 0.07, {bevel: 0.028, pebbleSquircle: 0.03}),
    creamMat,
    0,
    0.76,
    0,
    inkHex,
  );

  // 2 sculpted arched-back café chairs facing each other along Z
  for (const dir of [-1, 1]) {
    const cz = dir * 0.66;
    ctx.addSoftShadowDisc(g, 0, cz, 0.28, 0.28);
    ctx.addOrganicMesh(
      g,
      createOvalPebbleSlabGeometry(0.23, 0.23, 0.075, {bevel: 0.03, pebbleSquircle: 0.02}),
      chairMat,
      0,
      0.45,
      cz,
      inkHex,
    );
    for (const lx of [-0.13, 0.13]) {
      for (const lz of [-0.13, 0.13]) {
        ctx.addOrganicMesh(g, createTurnedLatheGeometry('taperLeg', 0.43, 0.022, 8), woodMat, lx, 0, cz + lz, inkHex);
      }
    }
    ctx.addOrganicMesh(
      g,
      createArchedPanelGeometry(0.38, 0.46, 0.065, 0.16, 0.024),
      chairMat,
      0,
      0.48,
      cz + dir * 0.20,
      inkHex,
    );
  }

  // Tabletop 3D Treats: turned sundae glass + milkshake + waffle plate + daisy vase
  const glassProfile: Array<[number, number]> = [
    [0.0, 0.0],
    [0.07, 0.0],
    [0.025, 0.04],
    [0.025, 0.09],
    [0.095, 0.20],
    [0.08, 0.22],
    [0.0, 0.20],
  ];
  ctx.addLathe(g, glassProfile, 12, variant % 2 === 0 ? pinkMat : mintMat, -0.17, 0.79, -0.10, inkHex);
  ctx.addSphere(g, 0.075, creamMat, -0.17, 1.03, -0.10, null);
  ctx.addSphere(g, 0.055, variant % 2 === 0 ? mintMat : pinkMat, -0.14, 1.07, -0.09, null);
  ctx.addSphere(g, 0.022, cherryMat, -0.17, 1.11, -0.10, null);

  // Tall pastel milkshake with straw
  ctx.addCyl(g, 0.055, 0.04, 0.19, 12, variant % 2 === 0 ? scoopYellowMat : pinkMat, 0.18, 0.89, 0.12, inkHex);
  ctx.addSphere(g, 0.056, creamMat, 0.18, 1.00, 0.12, null);
  ctx.addCyl(g, 0.008, 0.008, 0.14, 6, cherryMat, 0.20, 1.06, 0.12, null).rotation.z = -0.25;

  // Mini dessert plate with waffle cone + scoop
  ctx.addCyl(g, 0.12, 0.10, 0.02, 14, creamMat, 0.15, 0.80, -0.16, inkHex);
  const cone = ctx.addCone(g, 0.048, 0.14, 10, woodMat, 0.15, 0.84, -0.16, inkHex);
  cone.rotation.z = Math.PI / 2;
  ctx.addSphere(g, 0.052, pinkMat, 0.22, 0.85, -0.16, inkHex);

  // Center napkin holder / tiny vase
  ctx.addCyl(g, 0.036, 0.048, 0.11, 10, chairMat, -0.04, 0.85, 0.16, inkHex);
  ctx.addSphere(g, 0.038, scoopYellowMat, -0.04, 0.94, 0.16, inkHex);

  return g;
}

/**
 * Builds a detailed Officer / Doctor Workstation Desk with drawers, swivel chair,
 * computer monitor, glowing desk lamp, stacked folders, coffee mug & specialty props.
 */
export function buildDetailedOfficeWorkstation(
  ctx: Full3DRoomContext,
  parent: THREE.Object3D,
  opts: {
    name: string;
    x: number;
    z: number;
    rotY?: number;
    deskMat: THREE.Material;
    topMat: THREE.Material;
    chairMat: THREE.Material;
    accentMat: THREE.Material;
    inkHex: number;
    theme: 'police' | 'hospital';
  },
): THREE.Group {
  const {x, z, rotY = 0, deskMat, topMat, chairMat, accentMat, inkHex, theme} = opts;
  const g = new THREE.Group();
  g.name = opts.name;
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  parent.add(g);

  const metalMat = ctx.createCelMat({colorHex: 0xcbd8de, shadowTintHex: 0xa2b4bc, flatness: 0.76});
  const monitorMat = ctx.createCelMat({colorHex: 0x6c8094, shadowTintHex: 0x4c5e70, flatness: 0.78});
  const screenMat = ctx.createCelMat({colorHex: 0xc8eefc, shadowTintHex: 0x90cce0, flatness: 0.92, emissiveBoost: 0.2});
  const lampShadeMat = ctx.createCelMat({colorHex: 0xfff2be, shadowTintHex: 0xe6d08a, flatness: 0.9, emissiveBoost: 0.2});
  const paperMat = ctx.createCelMat({colorHex: 0xfffaf0, shadowTintHex: 0xe4dcc8, flatness: 0.9});
  ctx.registerEmissiveLampMat(screenMat, 0.14, 0.72);
  ctx.registerEmissiveLampMat(lampShadeMat, 0.16, 0.84);

  ctx.addSoftShadowDisc(g, 0, 0.08, 0.88, 0.68);
  // Desk body & bevelled top
  ctx.addRoundedBox(g, 1.44, 0.08, 0.76, 0.03, topMat, 0, 0.76, 0, inkHex);
  ctx.addRoundedBox(g, 0.44, 0.68, 0.68, 0.03, deskMat, 0.44, 0.36, 0, inkHex);
  for (let d = 0; d < 2; d++) {
    ctx.addBox(g, 0.36, 0.22, 0.04, topMat, 0.44, 0.22 + d * 0.28, 0.34, inkHex);
    ctx.addSphere(g, 0.022, metalMat, 0.44, 0.22 + d * 0.28, 0.37, inkHex);
  }
  ctx.addCyl(g, 0.036, 0.03, 0.72, 10, deskMat, -0.62, 0.36, -0.28, inkHex);
  ctx.addCyl(g, 0.036, 0.03, 0.72, 10, deskMat, -0.62, 0.36, 0.28, inkHex);
  ctx.addBox(g, 0.92, 0.48, 0.05, deskMat, -0.16, 0.46, -0.32, inkHex);

  // Computer monitor & keyboard
  ctx.addRoundedBox(g, 0.56, 0.38, 0.07, 0.02, monitorMat, -0.14, 1.12, -0.14, 0x425260);
  ctx.addBox(g, 0.48, 0.30, 0.08, screenMat, -0.14, 1.12, -0.13, null);
  ctx.addCyl(g, 0.04, 0.09, 0.14, 10, monitorMat, -0.14, 0.87, -0.14, 0x425260);
  ctx.addBox(g, 0.40, 0.025, 0.14, paperMat, -0.14, 0.81, 0.10, inkHex);

  // Desk lamp
  ctx.addCyl(g, 0.08, 0.10, 0.04, 12, metalMat, -0.54, 0.82, -0.18, inkHex);
  ctx.addCyl(g, 0.018, 0.018, 0.32, 8, metalMat, -0.54, 0.98, -0.18, inkHex);
  ctx.addLathe(
    g,
    [
      [0.16, 0.0],
      [0.12, 0.10],
      [0.06, 0.18],
      [0.0, 0.20],
    ],
    14,
    lampShadeMat,
    -0.54,
    1.10,
    -0.18,
    inkHex,
  );

  // Stacked folders + theme-specific props
  ctx.addBox(g, 0.30, 0.04, 0.24, accentMat, 0.44, 0.82, -0.12, inkHex);
  ctx.addBox(g, 0.28, 0.035, 0.22, paperMat, 0.44, 0.855, -0.12, inkHex).rotation.y = 0.14;
  if (theme === 'police') {
    // Walkie-talkie + pastel donut box + coffee mug
    ctx.addRoundedBox(g, 0.08, 0.16, 0.05, 0.015, monitorMat, 0.32, 0.88, 0.18, 0x3a4854);
    ctx.addCyl(g, 0.008, 0.008, 0.12, 6, monitorMat, 0.34, 1.00, 0.18, null);
    ctx.addCyl(g, 0.048, 0.042, 0.09, 10, paperMat, 0.54, 0.845, 0.18, inkHex);
    ctx.addRoundedBox(g, 0.24, 0.07, 0.22, 0.015, ctx.createCelMat({colorHex: 0xf8b8c8, flatness: 0.86}), -0.48, 0.835, 0.14, inkHex);
  } else {
    // Doctor clipboard + pill bottles + stethoscope loop
    ctx.addBox(g, 0.22, 0.025, 0.28, deskMat, 0.36, 0.812, 0.16, inkHex).rotation.y = -0.18;
    ctx.addBox(g, 0.18, 0.028, 0.23, paperMat, 0.36, 0.818, 0.16, null).rotation.y = -0.18;
    ctx.addCyl(g, 0.035, 0.035, 0.10, 10, accentMat, 0.56, 0.85, 0.08, inkHex);
    ctx.addCyl(g, 0.038, 0.038, 0.025, 10, paperMat, 0.56, 0.91, 0.08, inkHex);
    ctx.addTorus(g, 0.09, 0.016, 8, 16, monitorMat, -0.46, 0.82, 0.15, null).rotation.x = Math.PI / 2;
  }

  // Rolling Swivel Chair tucked cleanly on +Z side
  const swivel = new THREE.Group();
  swivel.position.set(-0.12, 0, 0.56);
  swivel.rotation.y = 0.16;
  g.add(swivel);
  ctx.addCyl(swivel, 0.04, 0.04, 0.30, 10, metalMat, 0, 0.24, 0, inkHex);
  for (let spoke = 0; spoke < 5; spoke++) {
    const ang = (spoke / 5) * Math.PI * 2;
    const leg = ctx.addCyl(swivel, 0.018, 0.018, 0.28, 6, metalMat, Math.cos(ang) * 0.13, 0.08, Math.sin(ang) * 0.13, null);
    leg.rotation.z = Math.PI / 2;
    leg.rotation.y = -ang;
    ctx.addSphere(swivel, 0.03, monitorMat, Math.cos(ang) * 0.25, 0.03, Math.sin(ang) * 0.25, null);
  }
  // Plump ergonomic swivel chair seat & arched backrest
  ctx.addOrganicMesh(
    swivel,
    createPlumpCushionGeometry(0.48, 0.10, 0.46, {puff: 0.14, roundness: 2.45, segs: [8, 5, 6]}),
    chairMat,
    0,
    0.44,
    0,
    inkHex,
  );
  ctx.addOrganicMesh(
    swivel,
    createPlumpCushionGeometry(0.46, 0.44, 0.10, {puff: 0.13, crownArch: 0.055, roundness: 2.4, segs: [8, 6, 5]}),
    chairMat,
    0,
    0.74,
    0.22,
    inkHex,
  );

  return g;
}
