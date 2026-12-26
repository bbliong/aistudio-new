import * as THREE from 'three';
import {ROOM_PLATES, type RoomPlateId} from './catalog';
import {
  createProceduralCanvas,
  createStorybook3DMaterial,
  makeCanvasTexture,
  type Full3DFootprintRect,
  type Full3DRoomBounds,
  type Full3DRoomHandle,
  type SharedStorybookTodUniforms,
} from './full3dStorybookCore';
import {type TimeOfDayId} from './timeOfDay';
import {TOWN3D_ALL_ENTERABLE_LANDMARKS, type TownLandmarkDef} from './town3dLayout';

export type RoomPortalKind = 'exit_town3d' | 'switch_room';

export interface RoomPortalAction {
  kind: RoomPortalKind;
  label: string;
  landmarkId: string;
  landmarkLabel: string;
  targetRoomId?: RoomPlateId;
}

export interface RoomSiblingDoorInfo {
  roomId: RoomPlateId;
  label: string;
  shortLabel: string;
}

export interface RoomBuildingConnections {
  landmark: TownLandmarkDef;
  roomId: RoomPlateId;
  roomLabel: string;
  exitLabel: string;
  siblingRooms: RoomSiblingDoorInfo[];
}

export interface RoomPortalPlacement {
  id: string;
  kind: RoomPortalKind;
  label: string;
  signTitle: string;
  signSubtitle: string;
  x: number;
  z: number;
  rotY: number;
  landmarkId: string;
  landmarkLabel: string;
  targetRoomId?: RoomPlateId;
  /** When true, attaches sign plaque + doormat + hit-box onto an existing architectural door */
  useExistingDoorMesh: boolean;
}

function getRoomLabel(roomId: RoomPlateId): string {
  return ROOM_PLATES.find((r) => r.id === roomId)?.label ?? roomId;
}

function makeShortRoomLabel(label: string): string {
  const trimmed = label.replace(/\s*\([^)]*\)/g, '').trim();
  return trimmed.length > 18 ? `${trimmed.slice(0, 17).trim()}…` : trimmed;
}

/**
 * Pure building-connectivity resolver backed by `TOWN3D_LANDMARKS` as single source of truth.
 * Guarantees every single one of the 45 Full 3D rooms links to its parent building in Peta 3D
 * plus any sibling interior rooms sharing the same building (e.g., Rumah Halo's 6 rooms).
 */
export function getRoomBuildingConnections(roomId: RoomPlateId): RoomBuildingConnections {
  const landmark =
    TOWN3D_ALL_ENTERABLE_LANDMARKS.find((lm) => lm.roomIds.includes(roomId)) ??
    TOWN3D_ALL_ENTERABLE_LANDMARKS[0];
  const siblingRooms: RoomSiblingDoorInfo[] = landmark.roomIds
    .filter((id) => id !== roomId)
    .map((id) => {
      const label = getRoomLabel(id);
      return {
        roomId: id,
        label,
        shortLabel: makeShortRoomLabel(label),
      };
    });

  return {
    landmark,
    roomId,
    roomLabel: getRoomLabel(roomId),
    exitLabel: 'Keluar ke Peta 3D',
    siblingRooms,
  };
}

function clearanceFromFootprints(
  x: number,
  z: number,
  footprints: readonly Full3DFootprintRect[],
): number {
  let minDistSq = Infinity;
  for (const rect of footprints) {
    const cx = Math.max(rect.minX, Math.min(x, rect.maxX));
    const cz = Math.max(rect.minZ, Math.min(z, rect.maxZ));
    const dx = x - cx;
    const dz = z - cz;
    const dSq = dx * dx + dz * dz;
    if (dSq < minDistSq) minDistSq = dSq;
  }
  return Math.sqrt(minDistSq);
}

interface WallSlotCandidate {
  x: number;
  z: number;
  rotY: number;
  probeX: number;
  probeZ: number;
  priorityBonus: number;
}

function pickBestPortalSlot(
  candidates: readonly WallSlotCandidate[],
  footprints: readonly Full3DFootprintRect[],
  occupied: ReadonlyArray<{x: number; z: number}> = [],
): WallSlotCandidate {
  let best = candidates[0];
  let bestScore = -Infinity;

  for (const c of candidates) {
    // Ensure two doors never collide with each other
    let tooClose = false;
    for (const occ of occupied) {
      if (Math.hypot(c.x - occ.x, c.z - occ.z) < 1.85) {
        tooClose = true;
        break;
      }
    }
    if (tooClose) continue;

    const clearance = clearanceFromFootprints(c.probeX, c.probeZ, footprints);
    // Once a doorway clears all furniture by >= 0.72m, prefer Front-POV-visible corners cleanly
    const clearScore = clearance < 0.72 ? clearance * 2.0 - 3.5 : Math.min(clearance, 1.05);
    const score = clearScore + c.priorityBonus;
    if (score > bestScore) {
      bestScore = score;
      best = c;
    }
  }
  return best;
}

/**
 * Computes deterministic, bounds-safe 3D door placements for any of the 45 Full 3D rooms:
 * - Always includes at least 1 Exit Door (`exit_town3d`) back to Peta 3D.
 * - Whenever the building has multiple rooms (e.g., Rumah Halo), also includes a
 *   Connecting Interior Door (`switch_room`) leading directly to the next sibling room.
 * - Prefers clear North back-wall corners so doors are immediately visible in default Front POV,
 *   automatically falling back to unobstructed near-back side-wall slots whenever furniture occupies the back wall.
 */
export function computeRoomPortalPlacements(
  roomId: RoomPlateId,
  bounds: Full3DRoomBounds,
  footprints: readonly Full3DFootprintRect[] = [],
): RoomPortalPlacement[] {
  const conn = getRoomBuildingConnections(roomId);
  const nextSibling = conn.siblingRooms[0];

  // Special case: `living_stairs` already has its iconic twin arched honey-oak doors
  // on the North back wall at x = -0.95 and x = +0.95! Wire interactive plaques & hit-boxes directly to them.
  if (roomId === 'living_stairs') {
    const portals: RoomPortalPlacement[] = [
      {
        id: 'portal_exit_town3d',
        kind: 'exit_town3d',
        label: conn.exitLabel,
        signTitle: 'KELUAR',
        signSubtitle: 'PETA KOTA 3D',
        x: -0.95,
        z: -bounds.halfD + 0.13,
        rotY: 0,
        landmarkId: conn.landmark.id,
        landmarkLabel: conn.landmark.shortLabel,
        useExistingDoorMesh: true,
      },
    ];
    if (nextSibling) {
      portals.push({
        id: `portal_room_${nextSibling.roomId}`,
        kind: 'switch_room',
        label: `Ke ${nextSibling.label}`,
        signTitle: 'RUANG LAIN',
        signSubtitle: nextSibling.shortLabel.toUpperCase(),
        x: 0.95,
        z: -bounds.halfD + 0.13,
        rotY: 0,
        landmarkId: conn.landmark.id,
        landmarkLabel: conn.landmark.shortLabel,
        targetRoomId: nextSibling.roomId,
        useExistingDoorMesh: true,
      });
    }
    return portals;
  }

  const northZ = -bounds.halfD + 0.09;
  const westX = -bounds.halfW + 0.08;
  const eastX = bounds.halfW - 0.08;
  const sideBackZ = Math.max(-bounds.halfD + 1.25, -bounds.halfD * 0.64);
  const sideBackMidZ = -bounds.halfD * 0.44;
  const sideMidZ = -bounds.halfD * 0.14;
  const sideFrontZ = Math.min(bounds.halfD - 1.15, bounds.halfD * 0.28);
  const backCornerX = Math.max(1.2, bounds.halfW - 1.15);

  const exitCandidates: WallSlotCandidate[] = [
    // Highest preference: North back-left corner (immediately visible straight ahead in Front POV!)
    {
      x: -backCornerX,
      z: northZ,
      rotY: 0,
      probeX: -backCornerX,
      probeZ: northZ + 0.72,
      priorityBonus: 1.8,
    },
    // Second preference: North back-right corner (also straight ahead in Front POV)
    {
      x: backCornerX,
      z: northZ,
      rotY: 0,
      probeX: backCornerX,
      probeZ: northZ + 0.72,
      priorityBonus: 1.55,
    },
    // Third preference: East or West wall near the back corners (visible in Front POV!)
    {
      x: eastX,
      z: sideBackZ,
      rotY: -Math.PI * 0.5,
      probeX: eastX - 0.72,
      probeZ: sideBackZ,
      priorityBonus: 1.25,
    },
    {
      x: westX,
      z: sideBackZ,
      rotY: Math.PI * 0.5,
      probeX: westX + 0.72,
      probeZ: sideBackZ,
      priorityBonus: 1.2,
    },
    {
      x: westX,
      z: sideBackMidZ,
      rotY: Math.PI * 0.5,
      probeX: westX + 0.72,
      probeZ: sideBackMidZ,
      priorityBonus: 0.9,
    },
    {
      x: eastX,
      z: sideBackMidZ,
      rotY: -Math.PI * 0.5,
      probeX: eastX - 0.72,
      probeZ: sideBackMidZ,
      priorityBonus: 0.85,
    },
    // Fallbacks along side walls
    {
      x: westX,
      z: sideMidZ,
      rotY: Math.PI * 0.5,
      probeX: westX + 0.72,
      probeZ: sideMidZ,
      priorityBonus: 0.3,
    },
    {
      x: westX,
      z: sideFrontZ,
      rotY: Math.PI * 0.5,
      probeX: westX + 0.72,
      probeZ: sideFrontZ,
      priorityBonus: 0.0,
    },
  ];

  const exitSlot = pickBestPortalSlot(exitCandidates, footprints);
  const occupied: Array<{x: number; z: number}> = [{x: exitSlot.x, z: exitSlot.z}];

  const portals: RoomPortalPlacement[] = [
    {
      id: 'portal_exit_town3d',
      kind: 'exit_town3d',
      label: conn.exitLabel,
      signTitle: 'KELUAR',
      signSubtitle: 'PETA KOTA 3D',
      x: exitSlot.x,
      z: exitSlot.z,
      rotY: exitSlot.rotY,
      landmarkId: conn.landmark.id,
      landmarkLabel: conn.landmark.shortLabel,
      useExistingDoorMesh: false,
    },
  ];

  if (nextSibling) {
    const siblingCandidates: WallSlotCandidate[] = [
      // Highest preference: North back-right corner (balanced opposite Exit Door)
      {
        x: backCornerX,
        z: northZ,
        rotY: 0,
        probeX: backCornerX,
        probeZ: northZ + 0.72,
        priorityBonus: 1.75,
      },
      // Second preference: East or West wall near back corners (visible in Front POV)
      {
        x: eastX,
        z: sideBackZ,
        rotY: -Math.PI * 0.5,
        probeX: eastX - 0.72,
        probeZ: sideBackZ,
        priorityBonus: 1.3,
      },
      {
        x: westX,
        z: sideBackMidZ,
        rotY: Math.PI * 0.5,
        probeX: westX + 0.72,
        probeZ: sideBackMidZ,
        priorityBonus: 1.1,
      },
      // Fallbacks along East & West walls
      {
        x: eastX,
        z: sideMidZ,
        rotY: -Math.PI * 0.5,
        probeX: eastX - 0.72,
        probeZ: sideMidZ,
        priorityBonus: 0.4,
      },
      {
        x: eastX,
        z: sideFrontZ,
        rotY: -Math.PI * 0.5,
        probeX: eastX - 0.72,
        probeZ: sideFrontZ,
        priorityBonus: 0.2,
      },
      {
        x: westX,
        z: sideFrontZ,
        rotY: Math.PI * 0.5,
        probeX: westX + 0.72,
        probeZ: sideFrontZ,
        priorityBonus: 0.0,
      },
    ];
    const sibSlot = pickBestPortalSlot(siblingCandidates, footprints, occupied);
    portals.push({
      id: `portal_room_${nextSibling.roomId}`,
      kind: 'switch_room',
      label: `Ke ${nextSibling.label}`,
      signTitle: 'RUANG LAIN',
      signSubtitle: nextSibling.shortLabel.toUpperCase(),
      x: sibSlot.x,
      z: sibSlot.z,
      rotY: sibSlot.rotY,
      landmarkId: conn.landmark.id,
      landmarkLabel: conn.landmark.shortLabel,
      targetRoomId: nextSibling.roomId,
      useExistingDoorMesh: false,
    });
  }

  return portals;
}

function createDoorPlaqueTexture(
  title: string,
  subtitle: string,
  isExit: boolean,
  anisotropy: number,
): THREE.CanvasTexture {
  const W = 512;
  const H = 192;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.fillStyle = isExit ? '#fff7df' : '#eef8ff';
    ctx.fillRect(0, 0, W, H);

    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, isExit ? 'rgba(255, 224, 152, 0.32)' : 'rgba(170, 220, 255, 0.28)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = isExit ? '#d97a2b' : '#3a7eb8';
    ctx.lineWidth = 14;
    ctx.strokeRect(10, 10, W - 20, H - 20);

    ctx.strokeStyle = isExit ? '#f4b553' : '#7ac2f0';
    ctx.lineWidth = 4;
    ctx.strokeRect(24, 24, W - 48, H - 48);

    ctx.fillStyle = isExit ? '#e58632' : '#4a90cc';
    ctx.fillRect(42, 34, W - 84, 54);

    ctx.fillStyle = '#fffdf7';
    ctx.font = 'bold 34px "Quicksand", "Nunito", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(isExit ? `← ${title}` : `${title} →`, W * 0.5, 62);

    ctx.fillStyle = isExit ? '#5b3922' : '#264666';
    ctx.font = 'bold 34px "Quicksand", "Nunito", system-ui, sans-serif';
    ctx.fillText(subtitle, W * 0.5, 134);
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX: 1, repeatY: 1, anisotropy});
}

function createDoorWoodPanelTexture(isExit: boolean, anisotropy: number): THREE.CanvasTexture {
  const W = 256;
  const H = 512;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.fillStyle = isExit ? '#efb66b' : '#f4c88c';
    ctx.fillRect(0, 0, W, H);

    for (let i = 0; i < 18; i++) {
      const gx = (i / 18) * W;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 246, 224, 0.14)' : 'rgba(176, 114, 52, 0.10)';
      ctx.fillRect(gx, 0, W / 26, H);
    }

    ctx.fillStyle = isExit ? '#e4a251' : '#e8b673';
    ctx.strokeStyle = '#9c6334';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(34, 248);
    ctx.lineTo(34, 118);
    ctx.arc(W * 0.5, 118, W * 0.5 - 34, Math.PI, 0, false);
    ctx.lineTo(W - 34, 248);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillRect(34, 286, W - 68, 184);
    ctx.strokeRect(34, 286, W - 68, 184);

    ctx.strokeStyle = 'rgba(255, 250, 232, 0.45)';
    ctx.lineWidth = 3;
    ctx.strokeRect(42, 294, W - 84, 168);
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX: 1, repeatY: 1, anisotropy});
}

function createDoormatTexture(isExit: boolean, anisotropy: number): THREE.CanvasTexture {
  const W = 256;
  const H = 128;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.fillStyle = isExit ? '#f7b977' : '#a8d9f0';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = isExit ? '#cf7735' : '#4a8ab8';
    ctx.lineWidth = 10;
    ctx.strokeRect(10, 10, W - 20, H - 20);
    ctx.fillStyle = 'rgba(255, 252, 240, 0.28)';
    for (let y = 26; y < H - 22; y += 16) {
      ctx.fillRect(20, y, W - 40, 6);
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX: 1, repeatY: 1, anisotropy});
}

/**
 * Attaches sculpted Bluey-style interactive 3D Exit Doors & Connecting Interior Doors
 * directly into any built `Full3DRoomHandle`.
 * Mutates `handle.portalHitMeshes` and wraps `handle.updateTimeOfDay` & `handle.dispose`
 * so Time-of-Day lighting and GPU disposal stay cleanly synchronized.
 */
export function attachRoomPortalsToFull3DRoom(
  roomId: RoomPlateId,
  handle: Full3DRoomHandle,
  footprints: readonly Full3DFootprintRect[],
  maxAnisotropy = 4,
): Full3DRoomHandle {
  const placements = computeRoomPortalPlacements(roomId, handle.bounds, footprints);
  if (placements.length === 0) return handle;

  const portalRoot = new THREE.Group();
  portalRoot.name = `room_portals_${roomId}`;

  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const texs: THREE.Texture[] = [];
  const hitMeshes: THREE.Object3D[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    texs.push(t);
    return t;
  };

  const sharedTod: SharedStorybookTodUniforms = {
    uTodTint: {value: new THREE.Color(0xffffff)},
    uTodWarmLamp: {value: 0},
    uSunPoolStrength: {value: 0.4},
    uLampWorldPos: {value: new THREE.Vector3(0, 2.5, 0)},
    uSunPoolBounds: {value: new THREE.Vector4(-2, 2, -2, 2)},
    uAerialColor: {value: new THREE.Color(0xc4e4ff)},
    uAerialParams: {value: new THREE.Vector3(44, 162, 0.0)},
    uBingMode: {value: 0.0},
  };
  const portalOutlineObjects: THREE.Object3D[] = [];

  const woodInkHex = 0x7b4e2d;
  const woodInkLineMat = trackMat(
    new THREE.LineBasicMaterial({
      color: woodInkHex,
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  const woodBackOutlineMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: woodInkHex,
      side: THREE.BackSide,
      polygonOffset: true,
      polygonOffsetFactor: 2.0,
      polygonOffsetUnits: 2.0,
      toneMapped: false,
    }),
  );

  const addPortalBox = (
    parent: THREE.Object3D,
    w: number,
    h: number,
    d: number,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
  ): THREE.Mesh => {
    const geo = trackGeo(new THREE.BoxGeometry(w, h, d));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    const edges = new THREE.LineSegments(trackGeo(new THREE.EdgesGeometry(geo, 30)), woodInkLineMat);
    edges.scale.setScalar(1.002);
    edges.userData.isStorybookOutline = true;
    portalOutlineObjects.push(edges);
    mesh.add(edges);
    parent.add(mesh);
    return mesh;
  };

  const addPortalOutlinedMesh = (
    parent: THREE.Object3D,
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    scaleOutline: number,
  ): THREE.Mesh => {
    const mesh = new THREE.Mesh(geo, mat);
    const outline = new THREE.Mesh(geo, woodBackOutlineMat);
    outline.scale.setScalar(scaleOutline);
    outline.userData.isStorybookOutline = true;
    portalOutlineObjects.push(outline);
    mesh.add(outline);
    parent.add(mesh);
    return mesh;
  };

  const oakFrameMat = trackMat(
    createStorybook3DMaterial(sharedTod, {
      colorHex: 0xe6a656,
      shadowTintHex: 0xba7c38,
      flatness: 0.45,
    }),
  );
  const brassMat = trackMat(
    createStorybook3DMaterial(sharedTod, {
      colorHex: 0xf7cf68,
      shadowTintHex: 0xc99635,
      flatness: 0.35,
    }),
  );
  const transomMat = trackMat(
    createStorybook3DMaterial(sharedTod, {
      colorHex: 0xcbe8f6,
      shadowTintHex: 0x9ac6e2,
      emissiveBoost: 0.18,
      flatness: 0.6,
    }),
  );
  const plaqueFrameExitMat = trackMat(
    createStorybook3DMaterial(sharedTod, {
      colorHex: 0xdf8435,
      shadowTintHex: 0xaa5a1c,
      flatness: 0.42,
    }),
  );
  const plaqueFrameRoomMat = trackMat(
    createStorybook3DMaterial(sharedTod, {
      colorHex: 0x4f94ce,
      shadowTintHex: 0x2f6899,
      flatness: 0.42,
    }),
  );
  const hitBoxMat = trackMat(
    new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0.001,
      depthWrite: false,
      colorWrite: false,
      toneMapped: false,
    }),
  );

  for (const p of placements) {
    const isExit = p.kind === 'exit_town3d';
    const doorGroup = new THREE.Group();
    doorGroup.name = p.id;
    doorGroup.position.set(p.x, 0, p.z);
    doorGroup.rotation.y = p.rotY;

    const dw = 1.24;
    const rectH = 2.24;
    const archR = dw * 0.5;

    if (!p.useExistingDoorMesh) {
      // 1. Sculpted Bluey-style Honey-Oak Arched Door Casing
      addPortalBox(doorGroup, 0.13, rectH, 0.15, oakFrameMat, -archR - 0.045, rectH * 0.5, 0.04);
      addPortalBox(doorGroup, 0.13, rectH, 0.15, oakFrameMat, archR + 0.045, rectH * 0.5, 0.04);

      const archGeo = trackGeo(new THREE.TorusGeometry(archR + 0.045, 0.068, 12, 28, Math.PI));
      const archTrim = addPortalOutlinedMesh(doorGroup, archGeo, oakFrameMat, 1.03);
      archTrim.position.set(0, rectH, 0.05);

      const fanGeo = trackGeo(new THREE.CircleGeometry(archR - 0.01, 24, 0, Math.PI));
      const fanMesh = new THREE.Mesh(fanGeo, transomMat);
      fanMesh.position.set(0, rectH, 0.032);
      doorGroup.add(fanMesh);

      addPortalBox(doorGroup, dw + 0.06, 0.075, 0.11, oakFrameMat, 0, rectH, 0.055);

      const doorFaceTex = trackTex(createDoorWoodPanelTexture(isExit, maxAnisotropy));
      const doorFaceMat = trackMat(
        createStorybook3DMaterial(sharedTod, {
          colorHex: 0xffffff,
          shadowTintHex: 0xd4a46a,
          map: doorFaceTex,
          flatness: 0.48,
        }),
      );
      addPortalBox(doorGroup, dw - 0.05, rectH - 0.04, 0.07, oakFrameMat, 0, rectH * 0.5, 0.015);
      const facePlane = new THREE.Mesh(
        trackGeo(new THREE.PlaneGeometry(dw - 0.07, rectH - 0.06)),
        doorFaceMat,
      );
      facePlane.position.set(0, rectH * 0.5, 0.058);
      doorGroup.add(facePlane);

      // Threshold sill plate
      addPortalBox(doorGroup, dw + 0.24, 0.055, 0.22, oakFrameMat, 0, 0.028, 0.06);

      // Brass backplate & smooth doorknob
      addPortalBox(doorGroup, 0.075, 0.18, 0.025, brassMat, dw * 0.34, 1.08, 0.072);
      const knobGeo = trackGeo(new THREE.SphereGeometry(0.052, 20, 14));
      const knob = addPortalOutlinedMesh(doorGroup, knobGeo, brassMat, 1.1);
      knob.position.set(dw * 0.34, 1.08, 0.115);
    }

    // 2. Hand-Painted Storybook Hanging Wooden Sign Plaque (clearly readable in default POV!)
    const plaqueTex = trackTex(
      createDoorPlaqueTexture(p.signTitle, p.signSubtitle, isExit, maxAnisotropy),
    );
    const plaqueFaceMat = trackMat(
      new THREE.MeshBasicMaterial({
        map: plaqueTex,
        toneMapped: false,
      }),
    );
    const plaqueY = p.useExistingDoorMesh ? 1.88 : 1.72;
    const plaqueBack = addPortalBox(
      doorGroup,
      0.96,
      0.36,
      0.04,
      isExit ? plaqueFrameExitMat : plaqueFrameRoomMat,
      0,
      plaqueY,
      0.095,
    );
    const plaqueFront = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(0.92, 0.32)),
      plaqueFaceMat,
    );
    plaqueFront.position.set(0, 0, 0.024);
    plaqueBack.add(plaqueFront);

    // 3. Cozy Woven Pastel Doormat lying cleanly in front of the door (non-flickering)
    const matTex = trackTex(createDoormatTexture(isExit, maxAnisotropy));
    const matMaterial = trackMat(
      createStorybook3DMaterial(sharedTod, {
        colorHex: 0xffffff,
        shadowTintHex: 0xd0b08d,
        map: matTex,
        flatness: 0.55,
      }),
    );
    addPortalBox(doorGroup, 1.16, 0.026, 0.58, matMaterial, 0, 0.018, 0.54);

    // 4. Invisible Clickable Raycast Hit-Box covering the entire doorway + sign
    const portalAction: RoomPortalAction = {
      kind: p.kind,
      label: p.label,
      landmarkId: p.landmarkId,
      landmarkLabel: p.landmarkLabel,
      targetRoomId: p.targetRoomId,
    };
    const hitGeo = trackGeo(new THREE.BoxGeometry(1.42, 2.85, 0.42));
    const hitMesh = new THREE.Mesh(hitGeo, hitBoxMat);
    hitMesh.name = `${p.id}_hitbox`;
    hitMesh.position.set(0, 1.42, 0.14);
    hitMesh.userData.roomPortal = portalAction;
    doorGroup.add(hitMesh);
    hitMeshes.push(hitMesh);

    portalRoot.add(doorGroup);
  }

  handle.group.add(portalRoot);
  handle.portalHitMeshes = [...(handle.portalHitMeshes ?? []), ...hitMeshes];

  const origUpdateTod = handle.updateTimeOfDay;
  handle.updateTimeOfDay = (todId: TimeOfDayId) => {
    if (todId === 'night') {
      sharedTod.uTodTint.value.setHex(0x8ba2cf);
      sharedTod.uTodWarmLamp.value = 0.72;
    } else if (todId === 'afternoon') {
      sharedTod.uTodTint.value.setHex(0xffe1c4);
      sharedTod.uTodWarmLamp.value = 0.25;
    } else {
      sharedTod.uTodTint.value.setHex(0xffffff);
      sharedTod.uTodWarmLamp.value = 0;
    }
    origUpdateTod(todId);
  };

  const origSetVisualStyle = handle.setVisualStyle;
  handle.setVisualStyle = (style) => {
    const isBing = style === 'bing';
    if (sharedTod.uBingMode) {
      sharedTod.uBingMode.value = isBing ? 1.0 : 0.0;
    }
    for (const obj of portalOutlineObjects) {
      obj.visible = !isBing;
    }
    origSetVisualStyle?.(style);
  };

  const origDispose = handle.dispose;
  handle.dispose = () => {
    portalRoot.removeFromParent();
    for (const g of geos) g.dispose();
    for (const m of mats) m.dispose();
    for (const t of texs) t.dispose();
    origDispose();
  };

  return handle;
}
