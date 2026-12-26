import * as THREE from 'three';

export interface SwivelChairPropState {
  visible: boolean;
  x: number;
  y: number;
  z: number;
  rotY: number;
  tiltZ?: number;
  shadowOpacity?: number;
}

export interface SwivelChairPropHandle {
  root: THREE.Group;
  update: (state: SwivelChairPropState) => void;
  dispose: () => void;
}

function makeRoundedInkMesh(
  geo: THREE.BufferGeometry,
  colorHex: number,
  inkHex: number,
  outlineScale = 1.06,
): THREE.Group {
  const group = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({color: colorHex});
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = 2;
  group.add(mesh);

  const inkMat = new THREE.MeshBasicMaterial({
    color: inkHex,
    side: THREE.BackSide,
  });
  const outline = new THREE.Mesh(geo, inkMat);
  outline.scale.setScalar(outlineScale);
  outline.renderOrder = 1;
  group.add(outline);

  return group;
}

function createSoftShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 10, 64, 64, 60);
  grad.addColorStop(0, 'rgba(72, 48, 30, 0.42)');
  grad.addColorStop(0.65, 'rgba(72, 48, 30, 0.16)');
  grad.addColorStop(1, 'rgba(72, 48, 30, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Stylized pastel sage-green Bluey bedroom swivel desk chair with 5 caster wheels.
 * Used in the 'bed_toss' ("Terbang ke Kasur") scene where Kid #2 sits eagerly before launch.
 */
export function buildSwivelChairProp(): SwivelChairPropHandle {
  const root = new THREE.Group();
  root.name = 'swivel_chair_prop';
  root.visible = false;

  const disposablesGeo: THREE.BufferGeometry[] = [];
  const disposablesMat: THREE.Material[] = [];
  const disposablesTex: THREE.Texture[] = [];

  const track = (g: THREE.Group) => {
    g.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        disposablesGeo.push(obj.geometry);
        if (Array.isArray(obj.material)) {
          disposablesMat.push(...obj.material);
        } else {
          disposablesMat.push(obj.material);
        }
      }
    });
    return g;
  };

  // Soft floor contact shadow
  const shadowTex = createSoftShadowTexture();
  disposablesTex.push(shadowTex);
  const shadowGeo = new THREE.PlaneGeometry(0.95, 0.56);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });
  disposablesGeo.push(shadowGeo);
  disposablesMat.push(shadowMat);
  const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.y = 0.008;
  root.add(shadowMesh);

  // Pivot for subtle wobble/spin when hero is scooped off the chair
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const SAGE_MAIN = 0x7cb8a0;
  const SAGE_LIGHT = 0x97ceb8;
  const SAGE_INK = 0x3b6355;
  const SLATE_BASE = 0x4b5c63;
  const SLATE_INK = 0x263237;

  // 5-star caster base + wheels
  const legGeo = new THREE.BoxGeometry(0.055, 0.045, 0.28);
  const wheelGeo = new THREE.CylinderGeometry(0.036, 0.036, 0.032, 12);
  wheelGeo.rotateZ(Math.PI / 2);

  for (let i = 0; i < 5; i++) {
    const angle = (i * Math.PI * 2) / 5;
    const armGroup = new THREE.Group();
    armGroup.rotation.y = angle;
    const leg = track(makeRoundedInkMesh(legGeo.clone(), SLATE_BASE, SLATE_INK, 1.09));
    leg.position.set(0, 0.085, 0.14);
    leg.rotation.x = 0.16;
    armGroup.add(leg);

    const wheel = track(makeRoundedInkMesh(wheelGeo.clone(), 0x364348, SLATE_INK, 1.12));
    wheel.position.set(0, 0.038, 0.25);
    armGroup.add(wheel);
    bodyPivot.add(armGroup);
  }
  legGeo.dispose();
  wheelGeo.dispose();

  // Central gas lift stem
  const stem = track(
    makeRoundedInkMesh(new THREE.CylinderGeometry(0.044, 0.052, 0.28, 14), SLATE_BASE, SLATE_INK, 1.12),
  );
  stem.position.set(0, 0.22, 0);
  bodyPivot.add(stem);

  // Plump rounded sage-green seat cushion
  const seatGeo = new THREE.CylinderGeometry(0.28, 0.26, 0.11, 20);
  seatGeo.scale(1.12, 1, 1.02);
  const seat = track(makeRoundedInkMesh(seatGeo, SAGE_MAIN, SAGE_INK, 1.05));
  seat.position.set(0, 0.37, 0);
  bodyPivot.add(seat);

  // Subtle lighter seat top highlight pad
  const seatPadGeo = new THREE.CylinderGeometry(0.23, 0.24, 0.025, 18);
  seatPadGeo.scale(1.06, 1, 0.96);
  const seatPadMat = new THREE.MeshBasicMaterial({color: SAGE_LIGHT});
  disposablesGeo.push(seatPadGeo);
  disposablesMat.push(seatPadMat);
  const seatPad = new THREE.Mesh(seatPadGeo, seatPadMat);
  seatPad.position.set(0, 0.422, 0);
  seatPad.renderOrder = 3;
  bodyPivot.add(seatPad);

  // Curved back support spine
  const spine = track(
    makeRoundedInkMesh(new THREE.BoxGeometry(0.075, 0.28, 0.045), SLATE_BASE, SLATE_INK, 1.12),
  );
  spine.position.set(-0.24, 0.51, 0);
  spine.rotation.z = 0.16;
  bodyPivot.add(spine);

  // Rounded sage-green backrest cushion (positioned on -X so chair faces +X toward bed!)
  const backGeo = new THREE.BoxGeometry(0.095, 0.32, 0.46);
  const back = track(makeRoundedInkMesh(backGeo, SAGE_MAIN, SAGE_INK, 1.06));
  back.position.set(-0.27, 0.67, 0);
  back.rotation.z = 0.1;
  bodyPivot.add(back);

  // Two cute rounded side armrests
  for (const side of [-1, 1]) {
    const arm = track(
      makeRoundedInkMesh(new THREE.BoxGeometry(0.32, 0.055, 0.058), SAGE_LIGHT, SAGE_INK, 1.08),
    );
    arm.position.set(-0.04, 0.52, side * 0.26);
    bodyPivot.add(arm);

    const post = track(
      makeRoundedInkMesh(new THREE.BoxGeometry(0.045, 0.14, 0.045), SLATE_BASE, SLATE_INK, 1.12),
    );
    post.position.set(-0.06, 0.44, side * 0.26);
    bodyPivot.add(post);
  }

  const update = (state: SwivelChairPropState) => {
    root.visible = state.visible;
    if (!state.visible) return;
    root.position.set(state.x, state.y, state.z);
    bodyPivot.rotation.set(0, state.rotY, state.tiltZ ?? 0);
    shadowMat.opacity = state.shadowOpacity ?? 0.72;
  };

  const dispose = () => {
    for (const g of disposablesGeo) g.dispose();
    for (const m of disposablesMat) m.dispose();
    for (const t of disposablesTex) t.dispose();
  };

  return {root, update, dispose};
}
