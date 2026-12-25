import * as T from "three";
import {GLTFLoader} from "three/examples/jsm/loaders/GLTFLoader.js";
// Medan perang muram: pohon besar tempat bersembunyi di kiri, hutan Meshy
// (forest-tree.glb yang sama dengan battle) menyebar, asap melayang, abu
// jatuh, kilatan jauh, karung pasir/peti di arah medan tempur (+X).
const FOREST_GLB=new URL("./assets/forest-tree.glb",import.meta.url).href;
function rng(seed){let s=seed>>>0;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};}
function paint(w,h,draw){
  const c=document.createElement("canvas");c.width=w;c.height=h;
  draw(c.getContext("2d"),w,h);
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  return tex;
}
export function soloStage(scene){
  const rand=rng(20261225);
  scene.fog=new T.Fog(0x8a7f72,9,34);
  scene.background=new T.Color(0x9a8b78);
  const lambert=color=>new T.MeshLambertMaterial({color});
  const mesh=(geo,mat,x,y,z,parent=scene)=>{const m=new T.Mesh(geo,mat);m.position.set(x,y,z);parent.add(m);return m;};
  // Langit muram berasap.
  const sky=paint(2048,1024,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,0,h);
    for(const [y,col] of [[0,"#5d6a72"],[.45,"#8d8578"],[.72,"#b49b7c"],[1,"#8a7358"]])g.addColorStop(y,col);
    c.fillStyle=g;c.fillRect(0,0,w,h);
    for(let i=0;i<90;i++){ // gumpalan asap di langit
      c.fillStyle=`rgba(${70+rand()*40|0},${66+rand()*30|0},${60+rand()*25|0},${.10+rand()*.16})`;
      c.beginPath();c.ellipse(rand()*w,rand()*h*.62,90+rand()*260,18+rand()*42,0,0,Math.PI*2);c.fill();
    }
    const sun=c.createRadialGradient(w*.72,h*.58,10,w*.72,h*.58,260);
    sun.addColorStop(0,"rgba(255,214,150,.85)");sun.addColorStop(1,"rgba(255,214,150,0)");
    c.fillStyle=sun;c.fillRect(0,0,w,h);
    for(let layer=0;layer<3;layer++){ // siluet hutan jauh
      c.fillStyle=["#6d7a68","#55624f","#3f4c3c"][layer];
      for(let i=0;i<30;i++){
        const x=i*150-layer*60,y=h*.66+layer*70+Math.sin(i*5.3+layer)*36;
        c.beginPath();c.moveTo(x-190,h);c.bezierCurveTo(x-80,y+150,x-60,y,x,y);
        c.bezierCurveTo(x+60,y,x+90,y+160,x+210,h);c.fill();
      }
    }
  });
  sky.wrapS=T.RepeatWrapping;sky.repeat.x=2;
  mesh(new T.CylinderGeometry(30,30,20,48,1,true),
    new T.MeshBasicMaterial({map:sky,side:T.BackSide,fog:false}),0,5,0).rotation.y=Math.PI*.7;
  // Tanah hangus berlumpur.
  const groundTex=paint(2048,1024,(c,w,h)=>{
    c.fillStyle="#5c5a42";c.fillRect(0,0,w,h);
    for(let i=0;i<420;i++){
      c.fillStyle=["#4e4c38","#68644a","#57543e","#716c50"][i%4];
      c.beginPath();c.ellipse(rand()*w,rand()*h,26+rand()*120,12+rand()*40,rand()*3,0,Math.PI*2);c.fill();
    }
    for(let i=0;i<70;i++){ // bekas hangus
      c.fillStyle=`rgba(38,34,28,${.25+rand()*.4})`;
      c.beginPath();c.ellipse(rand()*w,rand()*h,18+rand()*70,8+rand()*24,rand()*3,0,Math.PI*2);c.fill();
    }
    c.fillStyle="#8a7554";c.fillRect(0,h*.42,w,h*.16); // jalur tanah ke medan tempur
    for(let i=0;i<1600;i++){
      c.fillStyle=["#7d684a","#9a825e","#6e5c40"][i%3];
      c.fillRect(rand()*w,h*.42+rand()*h*.16,4+rand()*8,2);
    }
    for(let i=0;i<900;i++){c.fillStyle=["#4a4c36","#65684a"][i%2];c.fillRect(rand()*w,rand()*h,3,2);}
  });
  mesh(new T.PlaneGeometry(90,50),new T.MeshBasicMaterial({map:groundTex}),0,0,0).rotation.x=-Math.PI/2;
  // Pohon besar tempat bersembunyi (batang prosedural tebal + tajuk gelap).
  const barkTex=paint(256,512,(c,w,h)=>{
    c.fillStyle="#4f3a28";c.fillRect(0,0,w,h);
    for(let i=0;i<150;i++){
      c.strokeStyle=["#3c2c1e","#5f4832","#33261955"][i%3];c.lineWidth=2+rand()*6;
      const x=rand()*w;c.beginPath();c.moveTo(x,-10);
      c.bezierCurveTo(x+rand()*24-12,h*.33,x+rand()*24-12,h*.66,x+rand()*18-9,h+10);c.stroke();
    }
    for(let i=0;i<40;i++){c.fillStyle="rgba(30,26,22,.5)";c.fillRect(rand()*w,rand()*h,4+rand()*10,10+rand()*30);}
  });
  barkTex.wrapS=barkTex.wrapT=T.RepeatWrapping;barkTex.repeat.set(3,2);
  const barkMat=new T.MeshLambertMaterial({map:barkTex});
  const leafMats=[0x3a5232,0x465f38,0x2f452c,0x52683e].map(col=>new T.MeshLambertMaterial({color:col,flatShading:true}));
  const blobGeo=new T.IcosahedronGeometry(1,0);
  const bigTree=new T.Group();bigTree.position.set(-2.35,0,-.75);scene.add(bigTree);
  const trunk=mesh(new T.CylinderGeometry(.42,.78,5.6,11),barkMat,0,2.8,0,bigTree);
  trunk.rotation.z=.045;
  for(let i=0;i<6;i++){ // akar menonjol
    const ang=i*Math.PI/3+rand()*.5;
    const root=mesh(new T.CylinderGeometry(.07,.2,1.5,6),barkMat,Math.cos(ang)*.62,.22,Math.sin(ang)*.62,bigTree);
    root.rotation.set(Math.sin(ang)*1.15,0,-Math.cos(ang)*1.15);
  }
  for(let i=0;i<6;i++){ // cabang besar
    const ang=i/6*Math.PI*2+rand()*.6,len=2+rand()*1.1;
    const br=mesh(new T.CylinderGeometry(.06,.17,len,6),barkMat,Math.cos(ang)*len*.34,4.6+len*.3,Math.sin(ang)*len*.34,bigTree);
    br.rotation.set(Math.sin(ang)*.72,0,-Math.cos(ang)*.72);
  }
  for(let i=0;i<26;i++){
    const ang=rand()*Math.PI*2,rr=2.5*Math.sqrt(rand());
    const s=1+rand()*1.15;
    const blob=mesh(blobGeo,leafMats[i%4],Math.cos(ang)*rr,5.6+(rand()-.4)*1.9,Math.sin(ang)*rr,bigTree);
    blob.scale.set(s,s*.72,s);blob.rotation.set(rand()*3,rand()*3,rand()*3);
  }
  // Hutan Meshy menyebar + fallback prosedural sederhana.
  const spots=[[-6.5,4.6,7],[5.5,5.2,6.6],[-7.5,-3,6.8],[7,-4.5,7.2],[-11,1,8],[11,-1,8.2],
    [-5,-7.5,7],[0,-8.5,7.6],[5.5,-7.8,7.1],[-12,-6,8.6],[12.5,-6.5,8.7],[-9,7,7.8],[9.5,7.2,7.9],
    [3.8,-11,8.4],[-4,-11.5,8.5],[14,3,8.4],[-14.5,3.5,8.5]];
  const fallbacks=spots.map(([x,z,h])=>{
    const g=new T.Group();g.position.set(x,0,z);scene.add(g);
    mesh(new T.CylinderGeometry(.22,.45,h*.5,7),barkMat,0,h*.25,0,g);
    for(let i=0;i<9;i++){
      const s=h*(.16+rand()*.1);
      const b=mesh(blobGeo,leafMats[i%4],(rand()-.5)*h*.4,h*(.58+rand()*.34),(rand()-.5)*h*.4,g);
      b.scale.set(s,s*.74,s);b.rotation.set(rand()*3,rand()*3,rand()*3);
    }
    return g;
  });
  window.__forestSource="procedural";
  new GLTFLoader().load(FOREST_GLB,gltf=>{
    const model=gltf.scene,bbox=new T.Box3().setFromObject(model);
    const size=bbox.getSize(new T.Vector3());if(!(size.y>0))return;
    const center=bbox.getCenter(new T.Vector3()),r=rng(991);
    spots.forEach(([x,z,h],i)=>{
      fallbacks[i].visible=false;
      const tree=model.clone(true),s=h/size.y,squash=.88+r()*.18;
      tree.scale.set(s*squash,s,s*squash);
      tree.position.set(x-center.x*s*squash,-bbox.min.y*s,z-center.z*s*squash);
      tree.rotation.y=r()*Math.PI*2;
      const tint=new T.Color(0xb9b2a4).offsetHSL(0,0,(r()-.5)*.08);
      tree.traverse(o=>{if(o.isMesh){o.material=o.material.clone();o.material.color.copy(tint);}});
      scene.add(tree);
    });
    window.__forestSource="glb";
  },undefined,()=>console.info("forest-tree.glb belum ada, memakai hutan prosedural."));
  // Karung pasir + peti + drum di arah medan tempur.
  const bagGeo=new T.SphereGeometry(1,14,10);
  const bagCols=[0xa08a62,0x8f7a56,0xab9568];
  for(const [wallX,gapLo,gapHi] of [[4.9,-.6,1.2],[8.6,-1.4,.2]]){
    for(let row=0;row<4;row++)for(let i=-8;i<=8;i++){
      const z=i*.34+(row%2)*.17;if(z>gapLo&&z<gapHi)continue;
      const m=mesh(bagGeo,lambert(bagCols[(i+row)%3<0?0:(i+row)%3]),wallX,.13+row*.18,z);
      m.scale.set(.17,.12,.22);m.rotation.y=((i*7+row)%5-2)*.08;
    }
  }
  const crateAt=(x,y,z,r)=>{
    const c=mesh(new T.BoxGeometry(.92,.5,.78),lambert(0x646e46),x,y,z);c.rotation.y=r;
    const lid=mesh(new T.BoxGeometry(.96,.06,.82),lambert(0x505c3a),x,y+.28,z);lid.rotation.y=r;
  };
  crateAt(2.6,.26,2.1,.15);crateAt(6.4,.26,-2.4,-.1);crateAt(6.35,.78,-2.35,.06);crateAt(-.4,.26,-3.4,.2);
  for(const [x,z] of [[3.4,-2.8],[7.6,2.6],[-3.8,2.8]]){
    mesh(new T.CylinderGeometry(.3,.3,.85,14),lambert(0x5c6a48),x,.43,z);
    mesh(new T.CylinderGeometry(.315,.315,.07,14),lambert(0x3f4a34),x,.72,z);
  }
  // Semak, batu, rumput kering.
  for(let i=0;i<46;i++){
    const x=(rand()-.5)*26,z=(rand()-.5)*15-1;
    if(Math.abs(x+1.4)<2.2&&Math.abs(z)<2)continue;
    const s=.18+rand()*.3;
    const b=mesh(blobGeo,leafMats[i%4],x,s*.55,z);b.scale.set(s,s*.66,s);
  }
  const rockGeo=new T.DodecahedronGeometry(1,0);
  for(let i=0;i<26;i++){
    const s=.1+rand()*.28;
    const r=mesh(rockGeo,lambert(0x7c7e74),(rand()-.5)*24,s*.45,(rand()-.5)*14-1);
    r.scale.set(s,s*.7,s*.8);r.rotation.set(rand()*3,rand()*3,rand()*3);
  }
  // Bayangan blob aktor.
  const soft=paint(128,128,c=>{
    const g=c.createRadialGradient(64,64,0,64,64,64);
    g.addColorStop(0,"rgba(24,20,14,.72)");g.addColorStop(1,"rgba(24,20,14,0)");
    c.fillStyle=g;c.fillRect(0,0,128,128);
  });
  const shadow=mesh(new T.PlaneGeometry(2.3,1.5),
    new T.MeshBasicMaterial({map:soft,transparent:true,depthWrite:false}),-1.4,.006,.2);
  shadow.rotation.x=-Math.PI/2;
  // Asap melayang (sprite lembut) + abu jatuh + kilatan jauh.
  const puffTex=paint(128,128,c=>{
    const g=c.createRadialGradient(64,64,4,64,64,62);
    g.addColorStop(0,"rgba(216,208,196,.55)");g.addColorStop(.6,"rgba(190,180,166,.28)");g.addColorStop(1,"rgba(190,180,166,0)");
    c.fillStyle=g;c.fillRect(0,0,128,128);
  });
  const smoke=Array.from({length:42},()=>{
    const s=new T.Sprite(new T.SpriteMaterial({map:puffTex,transparent:true,depthWrite:false,opacity:.3}));
    scene.add(s);return s;
  });
  const ashGeo=new T.BufferGeometry();
  const ashCount=420,ashPos=new Float32Array(ashCount*3),ashSeed=[];
  for(let i=0;i<ashCount;i++)ashSeed.push([rand()*24-8,rand()*7,rand()*14-6,rand()*10]);
  ashGeo.setAttribute("position",new T.BufferAttribute(ashPos,3));
  const ash=new T.Points(ashGeo,new T.PointsMaterial({color:0xd8d2c4,size:.035,transparent:true,opacity:.75,depthWrite:false}));
  scene.add(ash);
  const flash=new T.PointLight(0xffc37a,0,30,1.6);
  flash.position.set(11,2.2,-4);scene.add(flash);
  // Berkas cahaya muram dari celah tajuk.
  const shafts=[];
  for(const [x,z] of [[-3.4,-2.6],[.6,-3.6],[4.4,-3]]){
    const shaft=mesh(new T.ConeGeometry(1.5,10,16,1,true),
      new T.MeshBasicMaterial({color:0xffd9a0,transparent:true,opacity:.05,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,fog:false}),
      x,4.2,z);
    shaft.rotation.z=.5;shafts.push(shaft);
  }
  return (t,actorPos,war)=>{
    shadow.position.set(actorPos.x,.006,actorPos.z);
    smoke.forEach((s,i)=>{
      const drift=((t*(.14+(i%5)*.035)+i*2.7)%22)-9;
      s.position.set(drift,.7+((i*1.37)%3.4)+Math.sin(t*.4+i)*.22,-4.5+((i*1.93)%8.5));
      const size=2.2+((i*7)%5)*.9+war*.7;
      s.scale.set(size,size*.55,1);
      s.material.opacity=.16+.2*war+.08*Math.sin(t*.6+i*2);
    });
    for(let i=0;i<ashCount;i++){
      const [x,y,z,ph]=ashSeed[i];
      ashPos[i*3]=x+Math.sin(t*.7+ph)*.5+t*.12%3;
      ashPos[i*3+1]=7-((y+t*(.32+(i%4)*.07))%7);
      ashPos[i*3+2]=z+Math.cos(t*.5+ph)*.4;
    }
    ashGeo.attributes.position.needsUpdate=true;
    // Kilatan ledakan jauh: denyut tak beraturan, menguat saat perang penuh.
    const boom=Math.max(0,Math.sin(t*1.7)*Math.sin(t*4.3+1.2)-.86)*7;
    flash.intensity=boom*(6+26*war);
    shafts.forEach((s,i)=>s.material.opacity=.04+.025*Math.sin(t*.4+i*2)+.02*war);
  };
}
