import * as T from "three";
import {GLTFLoader} from "three/examples/jsm/loaders/GLTFLoader.js";

// Medan pertempuran mainan di celah hutan sore: dua dinding karung pasir
// berhadapan di kiri-kanan, peti tengah sebagai cover perebutan, ban bekas,
// tenda, tiang bendera, dikelilingi hutan (perimeter + latar, dua pohon
// framing di tepi depan supaya aktor/kamera tidak tertutup).
// Sumbu tempur = X (aktor kiri menyerang ke +X, aktor kanan ke -X).
//
// Pohon utama: `assets/forest-tree.glb` (pohon stylized Meshy, lihat
// popo-army-battle.md) di-clone menyebar dengan variasi skala/rotasi/tint.
// Skala otomatis dari bounding box (tinggi target per posisi), alas pohon
// ditaruh di tanah. Pohon prosedural di bawah jadi pelengkap ring jauh,
// dan fallback penuh bila file GLB tidak ada / gagal dimuat.
const FOREST_GLB=new URL("./assets/forest-tree.glb",import.meta.url).href;

// RNG deterministik supaya hutan sama di setiap muat (QA frame stabil).
function rng(seed){
  let s=seed>>>0;
  return ()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};
}

function paint(w,h,draw){
  const c=document.createElement("canvas");
  c.width=w;c.height=h;
  draw(c.getContext("2d"),w,h);
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
  tex.anisotropy=4;
  return tex;
}
function vista(c,w,h){
  // Langit sore hangat: biru pudar di atas, jingga keemasan di horizon.
  const grad=c.createLinearGradient(0,0,0,h*.66);
  for(const [y,color] of [[0,"#6f9fb4"],[.4,"#b8d2bd"],[.72,"#ffd9a0"],[1,"#ffb877"]])grad.addColorStop(y,color);
  c.fillStyle=grad;c.fillRect(0,0,w,h);
  const oval=(x,y,r,b,color)=>{c.fillStyle=color;c.beginPath();c.ellipse(x,y,r,b,0,0,Math.PI*2);c.fill();};
  for(const r of [230,184,140,104])oval(640,470,r,r,r===104?"#fff3cf":"#ffdf9e3a");
  for(let i=0;i<70;i++)oval((613*i)%w,300+Math.sin(i*39)*110,40+52*(i%4),4+i%8,"#ffe9c855");
  // Siluet punggungan hutan jauh berlapis, makin gelap makin dekat.
  for(let layer=0;layer<3;layer++){
    for(let i=0;i<26;i++){
      const x=i*190-90*layer,y=560+layer*130+Math.sin(6.1*i+layer)*70+Math.cos(i*13)*42;
      c.fillStyle=["#8fae8b","#5f8a63","#3d6647"][layer];
      c.beginPath();c.moveTo(x-320,h);
      c.bezierCurveTo(x-130,y+260,x-110,y,x,y);
      c.bezierCurveTo(x+105,y,x+150,y+290,x+380,h);c.fill();
      for(let j=0;j<11;j++)oval(x-50+10*j,y+8-(j%3)*5,13,8+j%9,c.fillStyle);
    }
  }
}
function ground(c,w,h){
  // Lantai hutan: lumut gelap, bercak tanah, daun gugur, celah tanah
  // pertempuran membentang kiri-kanan di tengah.
  c.fillStyle="#5d7a42";c.fillRect(0,0,w,h);
  const rand=rng(1234);
  for(let i=0;i<340;i++){
    c.fillStyle=["#526f3a","#68854a","#4a6636","#718f4e"][i%4];
    c.beginPath();
    c.ellipse(rand()*w,rand()*h,30+rand()*130,14+rand()*46,rand()*3,0,Math.PI*2);
    c.fill();
  }
  for(let i=0;i<5200;i++){
    c.fillStyle=["#476233","#7d9c52","#5c7c40","#86a45c"][i%4];
    c.fillRect(rand()*w,rand()*h,3+(i%5)*3,2);
  }
  // Daun gugur cokelat/jingga tersebar, lebih rapat di tepi celah.
  for(let i=0;i<1500;i++){
    c.fillStyle=["#a9713c","#c08a45","#8a5a30","#b57e3e"][i%4];
    c.save();c.translate(rand()*w,rand()*h);c.rotate(rand()*3);
    c.fillRect(0,0,5+rand()*7,3);c.restore();
  }
  c.fillStyle="#b99768";c.fillRect(0,h*.36,w,h*.28);
  for(let i=0;i<1400;i++){
    c.fillStyle=["#b8975e","#dcbd87","#c2a26a","#a98a55"][i%4];
    c.fillRect(rand()*w,h*.36+rand()*(h*.28),4+rand()*8,2);
  }
  // Bekas roda / jejak di jalur tanah.
  c.fillStyle="#b08d58";
  c.fillRect(0,h*.43,w,7);c.fillRect(0,h*.55,w,7);
  c.fillStyle="#e8d9ae";
  c.fillRect(0,h*.36,w,5);c.fillRect(0,h*.64-5,w,5);
}
function bark(c,w,h){
  c.fillStyle="#6b4a2f";c.fillRect(0,0,w,h);
  const rand=rng(77);
  for(let i=0;i<130;i++){
    const x=rand()*w;
    c.strokeStyle=["#54381f","#7d5a38","#46301c","#8a683f"][i%4];
    c.lineWidth=2+rand()*5;
    c.beginPath();c.moveTo(x,-10);
    c.bezierCurveTo(x+rand()*22-11,h*.33,x+rand()*22-11,h*.66,x+rand()*16-8,h+10);
    c.stroke();
  }
  for(let i=0;i<60;i++){
    c.fillStyle=["#3f2b16","#96754a"][i%2];
    c.fillRect(rand()*w,rand()*h,3+rand()*8,8+rand()*26);
  }
}

export function battleStage(scene){
  const basic=(color,map)=>new T.MeshBasicMaterial({color,map});
  const lambert=color=>new T.MeshLambertMaterial({color});
  const mesh=(geo,material,x,y,z,parent=scene)=>{
    const m=new T.Mesh(geo,material);parent.add(m);m.position.set(x,y,z);return m;
  };
  const box=(x,y,z,w,h,d,col,parent)=>mesh(new T.BoxGeometry(w,h,d),lambert(col),x,y,z,parent);
  const rand=rng(20261225);

  // Kabut sore hangat + latar langit; backdrop tidak ikut berkabut.
  scene.fog=new T.Fog(0xe8cf9e,10.5,30);
  scene.background=new T.Color(0xffd9a0);
  const vistaTex=paint(4096,1152,vista);
  vistaTex.wrapS=T.RepeatWrapping;vistaTex.repeat.x=2;
  const backdrop=mesh(new T.CylinderGeometry(19,19,14,48,1,true),
    new T.MeshBasicMaterial({map:vistaTex,side:T.BackSide,fog:false}),0,3.6,0);
  backdrop.rotation.y=Math.PI*.72;
  mesh(new T.PlaneGeometry(56,30),basic(0xffffff,paint(2048,1024,ground)),0,0,0).rotation.x=-Math.PI/2;

  // ---- Hutan ------------------------------------------------------------
  // Posisi pohon: [x,z,tinggiTarget]. Perimeter & latar; celah tengah
  // (|x|<5.2, |z|<3.2) bebas supaya aktor, cover, dan kamera leluasa.
  // Dua pohon framing tepi depan (x=+-4, z~3.6) tajuknya tinggi di atas
  // kepala aktor, batangnya di tepi frame shot lebar.
  const treeSpots=[
    [-4.05,3.75,6.6],[4.2,3.45,6.2],
    [-6.1,2.6,5.6],[-7.4,.6,6.4],[-6.4,-1.9,5.4],[-8.2,-3.4,6.8],
    [6.2,2.4,5.8],[7.6,.4,6.6],[6.5,-2.1,5.5],[8.4,-3.6,6.9],
    [-10.5,3.4,7.4],[-11,-.8,7.8],[-10.2,-5.2,7.2],
    [10.6,3.2,7.5],[11.2,-1,7.9],[10.4,-5.4,7.3],
    [-8.6,-5.6,6.6],[-6.9,-5.1,5.9],[-5.2,-5.9,6.3],[-3.6,-5.3,5.6],
    [3.8,-5.5,5.8],[5.4,-6,6.4],[7.1,-5.2,6],[8.8,-5.8,6.7],
    [-7.8,-8.2,7.6],[-5,-8.6,7.2],[-2.4,-8.3,7.8],[.2,-8.8,7.4],
    [2.8,-8.4,7.7],[5.6,-8.7,7.3],[8.1,-8.3,7.6],
    [-6.8,6.4,6.8],[6.9,6.2,6.7],[-9.6,6,7.6],[9.8,5.8,7.7],
    [-12.5,-8,8.4],[12.6,-8.2,8.5],[0,-11.5,8.6],[-6,-11,8.2],[6.2,-11.2,8.3],
  ];
  const barkTex=paint(256,512,bark);
  barkTex.wrapS=barkTex.wrapT=T.RepeatWrapping;barkTex.repeat.set(2,2);
  const barkMat=new T.MeshLambertMaterial({map:barkTex});
  const leafMats=[0x3f6b35,0x4c7a3a,0x5c8a42,0x6f9a48,0x87a94b,0x2f5a30]
    .map(col=>new T.MeshLambertMaterial({color:col,flatShading:true}));
  const trunkGeo=new T.CylinderGeometry(.32,.62,1,7);
  const branchGeo=new T.CylinderGeometry(.07,.16,1,6);
  const blobGeo=new T.IcosahedronGeometry(1,0);
  const forest=new T.Group();scene.add(forest);
  function proceduralTree(x,z,height){
    const tree=new T.Group();tree.position.set(x,0,z);
    tree.rotation.y=rand()*Math.PI*2;
    const trunkH=height*.46;
    const trunk=mesh(trunkGeo,barkMat,0,trunkH/2,0,tree);
    trunk.scale.set(height*.055,trunkH,height*.055);
    trunk.rotation.z=(rand()-.5)*.07;
    // Akar menonjol di pangkal.
    for(let i=0;i<4;i++){
      const root=mesh(branchGeo,barkMat,0,.1,0,tree);
      const ang=i*Math.PI/2+rand();
      root.position.set(Math.cos(ang)*height*.05,.08,Math.sin(ang)*height*.05);
      root.scale.set(1.6,height*.1,1.6);
      root.rotation.set(Math.sin(ang)*1.15,0,-Math.cos(ang)*1.15);
    }
    // Cabang menyebar ke tajuk.
    const branches=4+Math.floor(rand()*3);
    for(let i=0;i<branches;i++){
      const ang=(i/branches)*Math.PI*2+rand()*.8;
      const len=height*(.17+rand()*.1);
      const br=mesh(branchGeo,barkMat,0,trunkH*.92,0,tree);
      br.scale.set(1,len,1);
      br.position.x=Math.cos(ang)*len*.32;
      br.position.z=Math.sin(ang)*len*.32;
      br.position.y=trunkH*.92+len*.3;
      br.rotation.set(Math.sin(ang)*.68,0,-Math.cos(ang)*.68);
    }
    // Tajuk: banyak gumpalan daun flat-shaded variasi hijau, lebih terang
    // di sisi atas (kena matahari sore), gelap di bawah.
    const crownY=height*.72,crownR=height*.34;
    const blobs=15+Math.floor(rand()*6);
    for(let i=0;i<blobs;i++){
      const ang=rand()*Math.PI*2,rr=crownR*Math.sqrt(rand())*.85;
      const y=crownY+(rand()-.42)*height*.34;
      const s=height*(.15+rand()*.12);
      const blob=mesh(blobGeo,leafMats[Math.floor(rand()*leafMats.length)],
        Math.cos(ang)*rr,y,Math.sin(ang)*rr,tree);
      blob.scale.set(s,s*(.72+rand()*.3),s);
      blob.rotation.set(rand()*3,rand()*3,rand()*3);
    }
    const top=mesh(blobGeo,leafMats[4],0,height*.96,0,tree);
    top.scale.set(height*.17,height*.14,height*.17);
    forest.add(tree);
    return tree;
  }
  const proceduralTrees=treeSpots.map(([x,z,h])=>proceduralTree(x,z,h));
  // Ring jauh tetap prosedural sebagai pelengkap kedalaman di belakang
  // pohon GLB utama (dan seluruhnya jadi fallback bila GLB tidak ada).
  const isFar=([x,z])=>z<-7.5||Math.abs(x)>10.4;

  // Slot GLB Meshy: coba muat, bila berhasil gantikan pohon prosedural.
  window.__forestSource="procedural";
  new GLTFLoader().load(FOREST_GLB,gltf=>{
    const model=gltf.scene;
    const bbox=new T.Box3().setFromObject(model);
    const size=bbox.getSize(new T.Vector3());
    if(!(size.y>0))return;
    const center=bbox.getCenter(new T.Vector3());
    const glbForest=new T.Group();scene.add(glbForest);
    const spotRand=rng(991);
    treeSpots.forEach((spot,i)=>{
      if(isFar(spot))return; // pelengkap prosedural di ring jauh
      proceduralTrees[i].visible=false;
      const [x,z,h]=spot;
      const tree=model.clone(true);
      // Variasi skala, squash XZ, rotasi, dan tint warna per pohon supaya
      // clone satu GLB tidak terbaca seragam.
      const s=(h*(0.9+spotRand()*0.22))/size.y;
      const squash=0.88+spotRand()*0.18;
      tree.scale.set(s*squash,s,s*squash);
      tree.position.set(x-center.x*s*squash,-bbox.min.y*s,z-center.z*s*squash);
      tree.rotation.y=spotRand()*Math.PI*2;
      const tint=new T.Color(0xffffff)
        .offsetHSL((spotRand()-0.5)*0.035,(spotRand()-0.5)*0.08,(spotRand()-0.5)*0.07);
      tree.traverse(o=>{
        if(o.isMesh){
          o.material=o.material.clone();
          o.material.color.copy(tint);
        }
      });
      glbForest.add(tree);
    });
    window.__forestSource="glb";
    window.dispatchEvent(new Event("forest-ready"));
  },undefined,()=>{
    // File slot belum ada: hutan prosedural tetap tampil (fallback).
    console.info("forest-tree.glb belum ada, memakai hutan prosedural.");
  });

  // Semak di perimeter & dekat cover (tidak di jalur tempur tengah).
  const bushSpots=[];
  for(let i=0;i<46;i++){
    const ang=rand()*Math.PI*2,rr=5.4+rand()*5.5;
    const x=Math.cos(ang)*rr,z=Math.sin(ang)*rr*.72-1;
    if(Math.abs(x)<5&&Math.abs(z)<3.4)continue;
    bushSpots.push([x,z]);
  }
  bushSpots.push([-4.5,1.5],[4.6,1.4],[-3.8,-2.4],[3.9,-2.5],[-2.2,3.1],[2.3,3.2]);
  for(const [x,z] of bushSpots){
    const n=3+Math.floor(rand()*3);
    for(let i=0;i<n;i++){
      const s=.2+rand()*.26;
      const bush=mesh(blobGeo,leafMats[Math.floor(rand()*4)],
        x+(rand()-.5)*.7,s*.55,z+(rand()-.5)*.7);
      bush.scale.set(s,s*.68,s);
      bush.rotation.y=rand()*3;
    }
  }
  // Batu berlumut di tepi celah.
  const rockGeo=new T.DodecahedronGeometry(1,0);
  const rockMats=[0x8b8d84,0x767a70,0x9a9c90]
    .map(col=>new T.MeshLambertMaterial({color:col,flatShading:true}));
  for(let i=0;i<26;i++){
    const ang=rand()*Math.PI*2,rr=4.6+rand()*6;
    const x=Math.cos(ang)*rr,z=Math.sin(ang)*rr*.7-.6;
    if(Math.abs(x)<4.4&&Math.abs(z)<2.8)continue;
    if(z>1.1&&Math.abs(x)<6.2)continue;
    const s=.12+rand()*.3;
    const rock=mesh(rockGeo,rockMats[i%3],x,s*.45,z);
    rock.scale.set(s,s*.7,s*(.7+rand()*.6));
    rock.rotation.set(rand()*3,rand()*3,rand()*3);
  }
  // Rumpun rumput: kerucut pipih miring acak, rapat di luar jalur tanah.
  const grassGeo=new T.ConeGeometry(.06,.27,5);
  const grassMats=[0x5c8a42,0x6f9a48,0x4c7a3a]
    .map(col=>new T.MeshLambertMaterial({color:col,flatShading:true}));
  for(let i=0;i<240;i++){
    const x=(rand()-.5)*24,z=(rand()-.5)*15-1;
    if(Math.abs(z)<1.7&&Math.abs(x)<6.5)continue; // jalur tanah bersih
    if(z>2.1&&Math.abs(x)<6)continue; // foreground kamera bersih
    const tuft=mesh(grassGeo,grassMats[i%3],x,.14,z);
    tuft.scale.set(1,.7+rand()*.9,1);
    tuft.rotation.set((rand()-.5)*.5,rand()*3,(rand()-.5)*.5);
  }
  // Daun gugur 3D di tanah celah.
  const leafGeo=new T.PlaneGeometry(.12,.085);
  const fallenMats=[0xa9713c,0xc08a45,0x8a5a30,0xb57e3e]
    .map(col=>new T.MeshLambertMaterial({color:col,side:T.DoubleSide}));
  for(let i=0;i<110;i++){
    const x=(rand()-.5)*17,z=(rand()-.5)*11-1;
    const leaf=mesh(leafGeo,fallenMats[i%4],x,.012+rand()*.01,z);
    leaf.rotation.set(-Math.PI/2+(rand()-.5)*.4,0,rand()*3);
  }

  // Berkas cahaya sore semu: kerucut transparan miring dari celah tajuk
  // kiri-atas (searah matahari), berdenyut halus.
  const shafts=[];
  const shaftMat=new T.MeshBasicMaterial({color:0xffd98f,transparent:true,
    opacity:.07,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,fog:false});
  for(const [x,z,r] of [[-3.4,-2.6,1.5],[-.6,-3.6,1.1],[2.6,-3,1.3],[5,-1.6,.9],[-5.6,-.8,1]]){
    const shaft=mesh(new T.ConeGeometry(r,11,18,1,true),shaftMat.clone(),x,4.6,z);
    shaft.rotation.z=.52;shaft.rotation.x=-.14;
    shafts.push(shaft);
  }

  // Dua dinding karung pasir berhadapan (cover kiri & kanan).
  const bagGeo=new T.SphereGeometry(1,14,10);
  const bagCols=[0xb59a68,0xa98f5e,0xc0a574,0x9d8557];
  for(const wallX of [-2.55,2.55]){
    for(let row=0;row<4;row++){
      for(let i=-5;i<=5;i++){
        const bag=mesh(bagGeo,lambert(bagCols[(i+row*3+20)%4]),
          wallX+((i*7+row)%3-1)*.02,.13+row*.18,i*.34+(row%2)*.17);
        bag.scale.set(.17,.12,.22);
        bag.rotation.y=((i*13+row*7)%5-2)*.09;
      }
    }
    // Peti amunisi di ujung dinding.
    for(const [z,y,r] of [[-2.15,.24,.1],[-2.1,.72,-.07],[2.2,.24,-.12]]){
      const crate=box(wallX+(wallX<0?-.25:.25),y,z,.62,.46,.8,0x6d7a4a);crate.rotation.y=r;
      const lid=box(wallX+(wallX<0?-.25:.25),y+.25,z,.66,.06,.84,0x59663c);lid.rotation.y=r;
    }
  }
  // Cover tengah: tumpukan peti yang diperebutkan.
  for(const [x,y,z,r] of [[.05,.26,-.25,.06],[.0,.78,-.2,-.05],[-.1,.26,.62,-.1],[.55,.24,-.95,.18]]){
    const crate=box(x,y,z,.92,.5,.78,0x75804e);crate.rotation.y=r;
    const lid=box(x,y+.28,z,.96,.06,.82,0x5d6a3e);lid.rotation.y=r;
  }
  // Ban bekas + drum di sisi jalur.
  for(let i=0;i<3;i++){
    const tire=mesh(new T.TorusGeometry(.34,.13,10,22),lambert(0x33383c),1.55,.16+i*.27,1.75);
    tire.rotation.x=Math.PI/2;
  }
  for(const [x,z] of [[-1.7,-1.95],[-1.15,-2.1],[2.0,2.15]]){
    mesh(new T.CylinderGeometry(.3,.3,.85,16),lambert(0x66784c),x,.43,z);
    mesh(new T.CylinderGeometry(.315,.315,.07,16),lambert(0x46543a),x,.72,z);
  }
  // Tenda di latar dua sisi + pagar kayu.
  for(const [x,z,s] of [[-6.2,-4.6,1],[6.4,-4.9,.9],[-6.6,3.4,.8],[6.8,3.2,.85]]){
    const tent=new T.Group();scene.add(tent);tent.position.set(x,0,z);tent.scale.setScalar(s);
    tent.rotation.y=x<0?.5:-.5;
    const roof=mesh(new T.ConeGeometry(1.7,1.5,4),lambert(0x66784c),0,1.25,0,tent);
    roof.rotation.y=Math.PI/4;roof.scale.z=.72;
    box(0,.5,0,2.15,1,1.5,0x75875a,tent);
    box(0,.48,.76,.62,.96,.04,0x46543a,tent);
  }
  for(let i=-16;i<=16;i++)box(i*.62,.42,-5.4,.09,.84,.07,0x8a6a48);
  box(0,.68,-5.4,20,.09,.06,0x96754f);box(0,.3,-5.4,20,.09,.06,0x96754f);
  // Tiang bendera merah-putih di tengah latar.
  mesh(new T.CylinderGeometry(.035,.045,4.1,10),lambert(0xd8d2c2),0,2.05,-4.7);
  const flagTex=paint(256,160,c=>{
    c.fillStyle="#c94f42";c.fillRect(0,0,256,80);
    c.fillStyle="#f7f2e2";c.fillRect(0,80,256,80);
  });
  const flag=mesh(new T.PlaneGeometry(1.25,.78,12,1),
    new T.MeshBasicMaterial({map:flagTex,side:T.DoubleSide}),.65,3.68,-4.7);
  const flagBase=flag.geometry.attributes.position.array.slice();

  const soft=paint(128,128,c=>{
    const g=c.createRadialGradient(64,64,0,64,64,64);
    g.addColorStop(0,"#2e2410b5");g.addColorStop(1,"#2e241000");c.fillStyle=g;c.fillRect(0,0,128,128);
  });
  // Bayangan blob: 2 aktor x (kaki L, kaki R, badan) + bayangan pohon framing.
  const shadows=Array.from({length:6},(_,i)=>{
    const shadow=mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:soft,transparent:true,depthWrite:false}),0,.006,0);
    shadow.rotation.x=-Math.PI/2;
    shadow.scale.set(i%3===2?2.4:.8,i%3===2?1.3:.64,1);
    return shadow;
  });
  for(const [x,z] of treeSpots){
    const s=mesh(new T.PlaneGeometry(1,1),
      new T.MeshBasicMaterial({map:soft,transparent:true,depthWrite:false,opacity:.4}),
      x+.9,.004,z+.5);
    s.rotation.x=-Math.PI/2;s.scale.set(3.4,2.2,1);
  }
  const dust=Array.from({length:36},(_,i)=>{
    const mote=mesh(new T.SphereGeometry(1,7,4),basic(i%3?0xffe9b8:0xd8c491),0,0,0);
    mote.scale.set(.05,.018,.009);return mote;
  });
  // Serbuk sari / serangga kecil beterbangan kena cahaya sore.
  const glowTex=paint(64,64,c=>{
    const g=c.createRadialGradient(32,32,0,32,32,32);
    g.addColorStop(0,"#fff2c0ff");g.addColorStop(.4,"#ffd98f99");g.addColorStop(1,"#ffd98f00");
    c.fillStyle=g;c.fillRect(0,0,64,64);
  });
  const pollen=Array.from({length:44},()=>{
    const s=new T.Sprite(new T.SpriteMaterial({map:glowTex,transparent:true,
      depthWrite:false,blending:T.AdditiveBlending,opacity:.55}));
    scene.add(s);return s;
  });
  // Daun jatuh berputar pelan dari tajuk.
  const falling=Array.from({length:22},(_,i)=>{
    const leaf=mesh(leafGeo,fallenMats[i%4],0,0,0);
    leaf.material=fallenMats[i%4];
    return leaf;
  });
  // Semburan debu di titik kena tembakan: pool gumpalan yang mengembang & memudar.
  const puffTex=paint(128,128,c=>{
    const g=c.createRadialGradient(64,64,4,64,64,62);
    g.addColorStop(0,"#e8d5a8e6");g.addColorStop(.6,"#d9bd8a99");g.addColorStop(1,"#d9bd8a00");
    c.fillStyle=g;c.fillRect(0,0,128,128);
  });
  const puffs=Array.from({length:90},()=>{
    const s=new T.Sprite(new T.SpriteMaterial({map:puffTex,transparent:true,depthWrite:false,opacity:0}));
    s.visible=false;scene.add(s);return s;
  });

  // world: [{feetL,feetR,body}] posisi dunia tiap aktor; impacts: [[t,x,y,z],...]
  return (t,world,impacts)=>{
    world.forEach((w,i)=>{
      const [fl,fr,body]=[shadows[i*3],shadows[i*3+1],shadows[i*3+2]];
      fl.position.set(w.feetL.x,.008,w.feetL.z);
      fl.material.opacity=Math.max(.14,1-3.2*Math.max(0,w.feetL.y-.21));
      fr.position.set(w.feetR.x,.009,w.feetR.z);
      fr.material.opacity=Math.max(.14,1-3.2*Math.max(0,w.feetR.y-.21));
      body.position.set(w.body.x,.005,w.body.z);
      body.material.opacity=.55;
    });
    const pos=flag.geometry.attributes.position;
    for(let i=0;i<pos.count;i++){
      const x=flagBase[i*3];
      pos.setZ(i,.09*Math.sin(t*5+x*4.2)*(.2+x));
    }
    pos.needsUpdate=true;
    dust.forEach((m,i)=>{
      m.position.set(7-((i*37.7+t*(.3+i%5*.12))%14),
        2.4-((i*1.93+t*.24)%2.3)+.1*Math.cos(t*2+i),-3.6+(i*1.31)%6.4);
      m.rotation.set(i+t*2,i+Math.cos(t),t*1.3+i);
    });
    pollen.forEach((s,i)=>{
      const ph=i*2.399;
      s.position.set(
        Math.sin(ph)*6.5+Math.sin(t*.35+i)*.7,
        1.1+((i*1.37)%2.6)+Math.sin(t*.8+i*1.7)*.35,
        Math.cos(ph)*4.2-1+Math.cos(t*.28+i)*.6);
      const tw=.05+.045*(.5+.5*Math.sin(t*2.2+i*2.4));
      s.scale.set(tw,tw,1);
      s.material.opacity=.3+.35*(.5+.5*Math.sin(t*1.6+i));
    });
    falling.forEach((leaf,i)=>{
      const cycle=9+(i%5);
      const k=((t+i*1.73)%cycle)/cycle;
      leaf.position.set(-6+((i*2.93)%12)+Math.sin(t*1.4+i)*.5,
        4.6-k*4.4,-3.4+((i*1.61)%6));
      leaf.rotation.set(t*(1.2+i%3*.4)+i,t*.9+i*2,t*1.1);
    });
    shafts.forEach((shaft,i)=>{
      shaft.material.opacity=.085+.035*Math.sin(t*.45+i*1.9);
    });
    // Tiap dampak: 5 gumpalan menyebar dari titik kena selama .75 detik.
    let slot=0;
    for(const [at,x,y,z] of impacts){
      const k=(t-at)/.75;
      if(k<0||k>1)continue;
      for(let j=0;j<5&&slot<puffs.length;j++,slot++){
        const s=puffs[slot],ang=j*2.4+at*7,spread=.12+.55*k;
        s.visible=true;
        s.position.set(x+Math.cos(ang)*spread*.7,y+.12*k+((j%3)-1)*.09,z+Math.sin(ang)*spread*.7);
        const size=.34+1.15*k;
        s.scale.set(size,size*.78,1);
        s.material.opacity=.75*(1-k)*(k<.12?k/.12:1);
      }
    }
    for(;slot<puffs.length;slot++)puffs[slot].visible=false;
  };
}
