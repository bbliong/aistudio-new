import * as T from "three";

const clamp = T.MathUtils.clamp;
const mix = T.MathUtils.lerp;

function matBasic(color, extra = {}) {
  return new T.MeshBasicMaterial({color, ...extra});
}

function matToon(color, extra = {}) {
  return new T.MeshLambertMaterial({color, ...extra});
}

function outlineBox(w, h, d, color, outlineColor = 0x5c4333, thick = 0.018) {
  const g = new T.Group();
  const geo = new T.BoxGeometry(w, h, d);
  const mesh = new T.Mesh(geo, matToon(color));
  g.add(mesh);
  const edge = new T.Mesh(
    geo,
    new T.MeshBasicMaterial({color: outlineColor, side: T.BackSide}),
  );
  edge.scale.set((w + thick) / w, (h + thick) / h, (d + thick) / d);
  g.add(edge);
  return g;
}

function makeWoodCounterTexture() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#ecaa72";
  ctx.fillRect(0, 0, c.width, c.height);
  for (let i = 0; i < 6; i++) {
    const y = i * 42;
    ctx.fillStyle = i % 2 === 0 ? "rgba(160,98,52,0.08)" : "rgba(255,214,170,0.12)";
    ctx.fillRect(0, y, c.width, 40);
    ctx.fillStyle = "rgba(110,64,32,0.12)";
    ctx.fillRect(0, y + 40, c.width, 2);
  }
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.wrapS = T.RepeatWrapping;
  tex.wrapT = T.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

function makeBabyCarrierIconTexture() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#f9f6ef";
  ctx.fillRect(0, 0, 256, 256);

  // Soft outer rim
  ctx.strokeStyle = "#6c8c89";
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(128, 128, 114, 0, Math.PI * 2);
  ctx.stroke();

  // Inner teal circular baby-carrier sling icon matching storyboard Panel 5
  ctx.fillStyle = "#8bc5be";
  ctx.beginPath();
  ctx.arc(128, 122, 68, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#f9f6ef";
  ctx.beginPath();
  ctx.arc(128, 108, 42, 0, Math.PI * 2);
  ctx.fill();

  // Cute tiny sling straps
  ctx.strokeStyle = "#4d7d77";
  ctx.lineWidth = 18;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(76, 134);
  ctx.quadraticCurveTo(128, 204, 180, 134);
  ctx.stroke();

  // Tiny sleeping baby dot inside
  ctx.fillStyle = "#f7c7a8";
  ctx.beginPath();
  ctx.arc(128, 124, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#5c4333";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(121, 122, 3.5, 0.2, Math.PI - 0.2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(135, 122, 3.5, 0.2, Math.PI - 0.2);
  ctx.stroke();

  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}

function roundedBlock(w,h,d,r,color) {
  const path = new T.Shape();
  const x=w/2-r,y=h/2-r;
  path.moveTo(-x,-y);
  path.lineTo(x,-y); path.lineTo(x,y); path.lineTo(-x,y); path.closePath();
  const geometry = new T.ExtrudeGeometry(path,{depth:d-2*r,bevelThickness:r,bevelSize:r,bevelSegments:5});
  geometry.center();
  return new T.Mesh(geometry,matToon(color));
}

export function createBlueyGendongLights(scene) {
  const hemi = new T.HemisphereLight(0xfffafa, 0xf7cfae, 1.28);
  scene.add(hemi);
  const key = new T.DirectionalLight(0xffedd1, 2.1);
  key.position.set(-4.5, 6, 3.5);
  key.castShadow = true;
  key.shadow.mapSize.set(1024,1024);
  Object.assign(key.shadow.camera,{left:-5,right:5,bottom:-4,top:4,near:1,far:22});
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.normalBias = .012;
  key.shadow.bias = -.00025;
  scene.add(key);
  const fill = new T.DirectionalLight(0xd9eeff, 0.35);
  fill.position.set(5.0, 3.0, 4.0);
  scene.add(fill);
  const rim = new T.DirectionalLight(0xffe5bd,1.85);
  rim.position.set(3,3,-4);
  scene.add(rim);
}

export function gendongBayiStageBluey(scene, room, home, props) {
  const exterior = home;
  const kitchen = new T.Group();
  kitchen.name = "KitchenIsland";
  scene.background = new T.Color(0xb4e2f6);
  const birds = [];
  const wing = new T.Shape();
  wing.moveTo(0,0);
  wing.quadraticCurveTo(.12,.1,.32,.04);
  wing.quadraticCurveTo(.16,.045,0,-.038);
  const geometry = new T.ExtrudeGeometry(wing,{depth:.036, bevelEnabled:false,curveSegments:8});
  const ink = matBasic(0x435870);
  for (let i=0; i<6; i++) {
    const group = new T.Group();
    const lw = new T.Mesh(geometry,ink), rw = lw.clone();
    lw.scale.x = -1;
    const body = new T.Mesh(new T.SphereGeometry(.045,10,8),ink);
    body.scale.set(1.65,.85,1);
    group.add(lw,rw,body);
    group.userData = {baseX:-10+i*1.16,baseY:9.52+Math.abs(i-2)*.21,z:-2-(i%2)*.6,speed:2.6,phase:i*1.4};
    scene.add(group);
    birds.push({group,lw,rw});
  }

  scene.add(room);
  // Foreground wooden kitchen island / counter (characters stand directly behind it!)
  const woodTex = makeWoodCounterTexture();
  const counterTop = new T.Mesh(
    new T.BoxGeometry(8, 0.2, 3.87),
    new T.MeshStandardMaterial({map: woodTex,roughness:.65}),
  );
  counterTop.position.set(0, 1.18, 2.025);
  kitchen.add(counterTop);
  const counterEdge = new T.Mesh(new T.BoxGeometry(6.84, 0.04, 1.12), matBasic(0x6e472a));
  counterEdge.position.set(0, 1.07, 0.71);
  kitchen.add(counterEdge);

  const counterBody = outlineBox(6.6, 1.1, 0.98, 0xe8cfb0, 0x9b7a58, 0.04);
  counterBody.position.set(0, 0.54, 0.71);
  kitchen.add(counterBody);

  // Decorative wood drawer seams on front of counter
  for (const dx of [-2.1, -0.7, 0.7, 2.1]) {
    const seam = new T.Mesh(new T.BoxGeometry(1.22, 0.78, 0.03), matBasic(0xdcc09f));
    seam.position.set(dx, 0.55, 1.21);
    kitchen.add(seam);
  }

  // Purple electric kettle (teko listrik ungu) on counter right side
  const kettleGroup = new T.Group();
  kettleGroup.position.set(2.05, 1.28, 0.48);
  const kBase = new T.Mesh(new T.CylinderGeometry(0.21, 0.23, 0.06, 16), matToon(0x4a4354));
  kBase.position.y = 0.03;
  const kBody = new T.Mesh(new T.CylinderGeometry(0.16, 0.21, 0.46, 16), matToon(0x8c70b8));
  kBody.position.y = 0.28;
  const kLid = new T.Mesh(new T.CylinderGeometry(0.13, 0.16, 0.07, 16), matToon(0x5a4678));
  kLid.position.y = 0.53;
  const kSpout = new T.Mesh(new T.ConeGeometry(0.07, 0.2, 10), matToon(0x8c70b8));
  kSpout.position.set(-0.2, 0.34, 0);
  kSpout.rotation.z = 0.85;
  const kHandle = new T.Mesh(new T.TorusGeometry(0.13, 0.032, 8, 16, Math.PI), matToon(0x4a4354));
  kHandle.position.set(0.17, 0.3, 0);
  kHandle.rotation.z = -Math.PI / 2;
  kettleGroup.add(kBase, kBody, kLid, kSpout, kHandle);
  kitchen.add(kettleGroup);

  // Green retro toaster (toaster hijau) on far-right counter
  const toaster = roundedBlock(.56,.38,.36,.085,0x7cb88b);
  toaster.position.set(2.75, 1.47, 0.46);
  kitchen.add(toaster);
  const toasterSlot1 = new T.Mesh(new T.BoxGeometry(0.38, 0.03, 0.05), matBasic(0x3a4d3f));
  toasterSlot1.position.set(2.75, 1.67, 0.4);
  const toasterSlot2 = toasterSlot1.clone();
  toasterSlot2.position.z = 0.31;
  kitchen.add(toasterSlot1, toasterSlot2);

  // Hero prop 1: Yellow-green dish sponge on wooden table
  const sponge = new T.Group();
  const sYellow = roundedBlock(.38,.10,.26,.025,0xf2dc64);
  sYellow.position.y = 0.05;
  const sGreen = roundedBlock(.38,.042,.26,.013,0x6cae65);
  sGreen.position.y = 0.115;
  sponge.add(sYellow, sGreen);
  sponge.position.set(0.75, 1.28, 0.38);
  const poreGeo = new T.SphereGeometry(1,8,6);
  const poreMat = matToon(0xd4ab4c);
  for(let i=0;i<23;i++){
    const pore = new T.Mesh(poreGeo,poreMat);
    pore.scale.setScalar(.004+.004*(i%3));
    pore.position.set(-.158+.316*((i*17)%23)/22,.031+.038*((i*7)%13)/12,.126);
    sponge.add(pore);
  }
  kitchen.add(sponge);

  // Occlusion on the worktop, including the moving sponge.
  const shadeGeometry = new T.PlaneGeometry(1,1);
  function contact(x,z,w,d) {
    const mat = new T.ShaderMaterial({
      transparent:true,depthWrite:false,
      vertexShader:`varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec2 v; void main(){
        float a = 1.-smoothstep(.19,.5,length(v-.5));
        gl_FragColor=vec4(.19,.063,.028,.46*a);
      }`
    });
    const shade = new T.Mesh(shadeGeometry,mat);
    shade.rotation.x=-Math.PI/2;
    shade.position.set(x,1.282,z);
    shade.scale.set(w,d,1);
    kitchen.add(shade);
    return shade;
  }
  contact(2.09,.48,.94,.74);
  contact(2.78,.48,1,.67);
  const scrubShade = contact(0,0,.76,.52);
  const toyShade = contact(.23,.44,.86,.84);

  // Hero prop 2: Tiny circular baby-carrier toy (revealed in Panel 5!)
  const carrierToy = new T.Group();
  const diskTex = makeBabyCarrierIconTexture();
  const disk = new T.Mesh(
    new T.CylinderGeometry(0.24, 0.24, 0.05, 24),
    [
      matBasic(0x6c8c89),
      new T.MeshBasicMaterial({map: diskTex}),
      new T.MeshBasicMaterial({map: diskTex}),
    ],
  );
  disk.rotation.x = Math.PI / 2;
  disk.rotation.y = Math.PI / 2;
  carrierToy.add(disk);
  // Subtle outline rim
  const diskRim = new T.Mesh(
    new T.TorusGeometry(0.245, 0.018, 8, 24),
    matBasic(0x4b5c5a),
  );
  carrierToy.add(diskRim);
  carrierToy.visible = false;
  kitchen.add(carrierToy);

  scene.add(exterior);
  kitchen.traverse(o => {
    if (o.isMesh && o.material.side !== T.BackSide) {
      o.castShadow = !o.material.transparent;
      o.receiveShadow = true;
    }
  });
  kitchen.position.z = -.39;
  scene.add(kitchen);
  if (props) {
    kitchen.remove(sponge, scrubShade, carrierToy, toyShade);
    props({kitchen, contact});
  }

  return function updateStage(t, panel, bambangState, parkedPalm) {
    const isExt = panel.env === "exterior";
    exterior.visible = isExt;
    kitchen.visible = !isExt;
    room.visible = !isExt;

    for (const bird of birds) bird.group.visible = isExt;
    if (isExt) {
      for (const b of birds) {
        const u = b.group.userData;
        b.group.position.set(u.baseX + t * u.speed, u.baseY + Math.sin(t * 2.2 + u.phase) * 0.16, u.z);
        const flap = -.14 + Math.sin(t * 7.5 + u.phase) * .62;
        b.lw.rotation.z = flap;
        b.rw.rotation.z = -flap;
      }
      return;
    }

    if (props) return;
    // Panel 2: Bambang scrubs the wooden counter with the yellow-green sponge
    const palm = panel.id === "P2" ? bambangState.palm : parkedPalm;
    sponge.position.set(palm.x-.08, 1.28, Math.max(.31,palm.z+.53));
    scrubShade.position.x=sponge.position.x+.025;
    scrubShade.position.z=sponge.position.z;
    toyShade.visible=panel.id==="P6" && t>32.38;
    sponge.rotation.y = Math.sin(Math.min(t,12) * 5.8) * .18;

    // Panel 5: Raised clearly beside Bambang's right hand (between Ireng and Bambang);
    // Panel 6: set down gently on the wooden counter beside the sponge.
    if (panel.id === "P5") {
      carrierToy.visible = true;
      const hand = bambangState.palm;
      carrierToy.position.set(hand.x-.14,hand.y+.12,hand.z+.63);
      carrierToy.rotation.set(0, 0.18 + Math.sin(t * 2.6) * 0.14, 0.10 + Math.sin(t * 3.1) * 0.06);
    } else if (panel.id === "P6") {
      carrierToy.visible = true;
      const u = clamp((t - 31.8) / 0.65, 0, 1);
      const e = u * u * (3 - 2 * u);
      carrierToy.position.set(mix(bambangState.palm.x-.14, .23, e), mix(bambangState.palm.y+.12,1.32,e), mix(bambangState.palm.z+.63,.44,e));
      carrierToy.rotation.set(mix(0, -Math.PI / 2, e), 0, 0);
      // Support the lower edge of the tilted ring until the disk lies flat.
      const rimHeight = .245 * Math.cos(carrierToy.rotation.x) + .026;
      carrierToy.position.y = Math.max(carrierToy.position.y, 1.28 + rimHeight);
    } else {
      carrierToy.visible = false;
    }
    return {
      sponge: sponge.localToWorld(new T.Vector3(0,.115,0)),
      toy: carrierToy.getWorldPosition(new T.Vector3()),
    };
  };
}
