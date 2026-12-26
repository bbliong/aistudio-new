import * as THREE from 'three';

export interface YogaBallPropHandle {
  root: THREE.Group;
  update: (params: {
    visible: boolean;
    x: number;
    y: number;
    z: number;
    radius: number;
    spinX: number;
    spinZ: number;
    squashX: number;
    squashY: number;
    squashZ: number;
    shadowOpacity: number;
    impactBurst: number;
  }) => void;
  dispose: () => void;
}

/**
 * Generates a clean Bluey-style pastel mint-green yoga ball texture with soft molded
 * concentric shine bands so rolling motion reads crisply across both 2.5D and Orbit 3D cuts.
 */
function createYogaBallTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    // Rich pastel mint-green body matching Bluey's iconic Yoga Ball
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0.0, '#8ff0b6');
    grad.addColorStop(0.28, '#79e4a4');
    grad.addColorStop(0.74, '#67d894');
    grad.addColorStop(1.0, '#57c583');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);

    // Subtle molded equator bands (gives unmistakable rolling cue in motion)
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
    ctx.lineWidth = 5;
    for (const y of [86, 128, 170]) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }

    // Soft glossy cartoon specular arcs + little valve plug dot
    ctx.fillStyle = 'rgba(232, 255, 241, 0.42)';
    ctx.beginPath();
    ctx.ellipse(150, 68, 56, 20, -0.18, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(232, 255, 241, 0.26)';
    ctx.beginPath();
    ctx.ellipse(390, 74, 42, 16, 0.14, 0, Math.PI * 2);
    ctx.fill();

    // Subtle molded air plug circle
    ctx.fillStyle = '#48a872';
    ctx.beginPath();
    ctx.arc(256, 36, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#336b4c';
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function createBallShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 192;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(96, 96, 14, 96, 96, 90);
    grad.addColorStop(0, 'rgba(42, 34, 48, 0.52)');
    grad.addColorStop(0.62, 'rgba(42, 34, 48, 0.22)');
    grad.addColorStop(1, 'rgba(42, 34, 48, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 192, 192);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds the giant rolling mint-green 3D Cartoon Yoga Ball + grounded shadow + comic impact puff burst.
 * Bottom rests at local y = 0 so squash-and-stretch always stays flush with the floor.
 */
export function buildGiantYogaBallProp(): YogaBallPropHandle {
  const root = new THREE.Group();
  root.name = 'cinematic_giant_yoga_ball';
  root.visible = false;

  const ballTex = createYogaBallTexture();
  const shadowTex = createBallShadowTexture();

  // Squash pivot anchored at bottom center (y = 0)
  const squashGroup = new THREE.Group();
  root.add(squashGroup);

  const spinGroup = new THREE.Group();
  spinGroup.position.y = 1.0; // unit sphere rests flush on y = 0
  squashGroup.add(spinGroup);

  const sphereGeo = new THREE.SphereGeometry(1.0, 32, 24);
  const sphereMat = new THREE.MeshBasicMaterial({
    map: ballTex,
    toneMapped: false,
  });
  const ballMesh = new THREE.Mesh(sphereGeo, sphereMat);
  spinGroup.add(ballMesh);

  // Crisp Bluey-style deep pine-mint ink outline around the yoga ball
  const outlineMat = new THREE.MeshBasicMaterial({
    color: 0x33654a,
    side: THREE.BackSide,
    toneMapped: false,
  });
  const outlineMesh = new THREE.Mesh(sphereGeo, outlineMat);
  outlineMesh.scale.setScalar(1.032);
  spinGroup.add(outlineMesh);

  // Static specular gloss highlight billboard cap facing slightly up-front
  const sheenGeo = new THREE.CircleGeometry(0.28, 20);
  const sheenMat = new THREE.MeshBasicMaterial({
    color: 0xe6fff0,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
    toneMapped: false,
  });
  const sheenMesh = new THREE.Mesh(sheenGeo, sheenMat);
  sheenMesh.position.set(-0.34, 1.46, 0.78);
  sheenMesh.rotation.set(-0.42, -0.36, 0.25);
  sheenMesh.scale.set(1.2, 0.65, 1);
  squashGroup.add(sheenMesh);

  // Soft floor contact shadow under the giant ball
  const shadowGeo = new THREE.PlaneGeometry(2.4, 1.55);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    toneMapped: false,
  });
  const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.y = 0.012;
  root.add(shadowMesh);

  // Comic impact dust puffs & starburst petals (pop out during Cut 4 bump!)
  const impactGroup = new THREE.Group();
  impactGroup.visible = false;
  root.add(impactGroup);

  const puffGeo = new THREE.SphereGeometry(0.18, 12, 10);
  const puffMat = new THREE.MeshBasicMaterial({
    color: 0xfff8eb,
    transparent: true,
    opacity: 0.92,
    toneMapped: false,
  });
  const puffOutlineMat = new THREE.MeshBasicMaterial({
    color: 0x5c3c28,
    side: THREE.BackSide,
    toneMapped: false,
  });

  const starGeo = new THREE.OctahedronGeometry(0.13, 0);
  const starMat = new THREE.MeshBasicMaterial({
    color: 0xffd25a,
    toneMapped: false,
  });

  const puffSpecs: Array<{angle: number; lift: number; speed: number; isStar: boolean}> = [
    {angle: 0.2, lift: 0.95, speed: 1.35, isStar: false},
    {angle: 1.0, lift: 1.25, speed: 1.55, isStar: true},
    {angle: 1.8, lift: 1.15, speed: 1.25, isStar: false},
    {angle: 2.5, lift: 0.88, speed: 1.45, isStar: true},
    {angle: 3.3, lift: 1.05, speed: 1.3, isStar: false},
    {angle: 4.1, lift: 1.32, speed: 1.5, isStar: true},
    {angle: 4.9, lift: 0.92, speed: 1.28, isStar: false},
    {angle: 5.6, lift: 1.18, speed: 1.42, isStar: true},
  ];

  const impactParticles: Array<{mesh: THREE.Mesh; spec: (typeof puffSpecs)[number]}> = [];
  for (const spec of puffSpecs) {
    const mesh = new THREE.Mesh(spec.isStar ? starGeo : puffGeo, spec.isStar ? starMat : puffMat);
    const ol = new THREE.Mesh(spec.isStar ? starGeo : puffGeo, puffOutlineMat);
    ol.scale.setScalar(1.16);
    mesh.add(ol);
    impactGroup.add(mesh);
    impactParticles.push({mesh, spec});
  }

  return {
    root,
    update(params) {
      root.visible = params.visible;
      if (!params.visible) return;

      const r = Math.max(0.2, params.radius);
      root.position.set(params.x, 0, params.z);

      // Squash group handles floor bounce height + squash-and-stretch relative to ball radius
      squashGroup.position.y = Math.max(0, params.y);
      squashGroup.scale.set(r * params.squashX, r * params.squashY, r * params.squashZ);

      spinGroup.rotation.set(params.spinX, 0, params.spinZ);

      // Shadow softens slightly as the ball hops off the floor
      const airSoften = Math.max(0.35, 1 - Math.max(0, params.y) * 0.45);
      shadowMesh.scale.set(r * params.squashX * airSoften, r * params.squashZ * airSoften, 1);
      shadowMat.opacity = Math.max(0, Math.min(0.88, params.shadowOpacity * airSoften));

      // Comic impact puff burst
      const burst = Math.max(0, Math.min(1, params.impactBurst));
      if (burst > 0.01 && burst < 0.99) {
        impactGroup.visible = true;
        const popScale = Math.sin(burst * Math.PI);
        puffMat.opacity = 0.95 * (1 - burst * 0.6);
        for (const item of impactParticles) {
          const dist = r * (0.65 + burst * item.spec.speed * 0.95);
          item.mesh.position.set(
            Math.cos(item.spec.angle) * dist,
            r * item.spec.lift + Math.sin(burst * Math.PI) * 0.25,
            Math.sin(item.spec.angle) * dist * 0.55 + r * 0.45,
          );
          item.mesh.scale.setScalar(Math.max(0.05, popScale * (item.spec.isStar ? 1.15 : 1.35)));
          item.mesh.rotation.z = burst * 4.5 + item.spec.angle;
        }
      } else {
        impactGroup.visible = false;
      }
    },
    dispose() {
      sphereGeo.dispose();
      sphereMat.dispose();
      outlineMat.dispose();
      sheenGeo.dispose();
      sheenMat.dispose();
      shadowGeo.dispose();
      shadowMat.dispose();
      puffGeo.dispose();
      puffMat.dispose();
      puffOutlineMat.dispose();
      starGeo.dispose();
      starMat.dispose();
      ballTex.dispose();
      shadowTex.dispose();
    },
  };
}
