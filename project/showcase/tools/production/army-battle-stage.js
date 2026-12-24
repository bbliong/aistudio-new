import * as T from "three";

// Medan pertempuran mainan: dua dinding karung pasir berhadapan di kiri-kanan,
// peti tengah sebagai cover perebutan, ban bekas, tenda, tiang bendera.
// Sumbu tempur = X (aktor kiri menyerang ke +X, aktor kanan ke -X).
function paint(w,h,draw){
  const c=document.createElement("canvas");
  c.width=w;c.height=h;
  draw(c.getContext("2d"),w,h);
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
  tex.anisotropy=4;
  return tex;
}
function vista(c,w,h){
  const grad=c.createLinearGradient(0,0,0,h*.66);
  for(const [y,color] of [[0,"#7fb6c9"],[.45,"#c4e2d2"],[.78,"#ffe6b0"],[1,"#ffd9a0"]])grad.addColorStop(y,color);
  c.fillStyle=grad;c.fillRect(0,0,w,h);
  const oval=(x,y,r,b,color)=>{c.fillStyle=color;c.beginPath();c.ellipse(x,y,r,b,0,0,Math.PI*2);c.fill();};
  for(const r of [210,168,128,96])oval(640,470,r,r,r===96?"#fffbe1":"#fff7ca3a");
  for(let i=0;i<70;i++)oval((613*i)%w,300+Math.sin(i*39)*110,40+52*(i%4),4+i%8,"#ffffff55");
  for(let layer=0;layer<3;layer++){
    for(let i=0;i<22;i++){
      const x=i*220-90*layer,y=600+layer*120+Math.sin(6.1*i+layer)*70+Math.cos(i*13)*42;
      c.fillStyle=["#a9c69b","#7fae7d","#55855c"][layer];
      c.beginPath();c.moveTo(x-320,h);
      c.bezierCurveTo(x-130,y+260,x-110,y,x,y);
      c.bezierCurveTo(x+105,y,x+150,y+290,x+380,h);c.fill();
      for(let j=0;j<9;j++)oval(x-40+10*j,y+10-(j%3)*4,12,7+j%8,c.fillStyle);
    }
  }
}
function ground(c,w,h){
  c.fillStyle="#8fae62";c.fillRect(0,0,w,h);
  for(let i=0;i<2600;i++){
    c.fillStyle=["#7d9c52","#a3bd74","#93b168","#86a45c"][i%4];
    c.fillRect((i*733)%w,(i*389)%h,3+(i%5)*3,2);
  }
  // Jalur tanah pertempuran membentang kiri-kanan di tengah.
  c.fillStyle="#d9bd8a";c.fillRect(0,h*.36,w,h*.28);
  for(let i=0;i<900;i++){
    c.fillStyle=["#cbb07e","#e6cb9c","#d2b586"][i%3];
    c.fillRect((i*521)%w,h*.36+((i*271)%(h*.28)),4,2);
  }
  c.fillStyle="#f4ead2";
  c.fillRect(0,h*.36,w,6);c.fillRect(0,h*.64-6,w,6);
}
export function battleStage(scene){
  const basic=(color,map)=>new T.MeshBasicMaterial({color,map});
  const lambert=color=>new T.MeshLambertMaterial({color});
  const mesh=(geo,material,x,y,z,parent=scene)=>{
    const m=new T.Mesh(geo,material);parent.add(m);m.position.set(x,y,z);return m;
  };
  const box=(x,y,z,w,h,d,col,parent)=>mesh(new T.BoxGeometry(w,h,d),lambert(col),x,y,z,parent);
  // Latar melingkar supaya kamera over-shoulder dari dua sisi tetap dapat langit.
  const vistaTex=paint(4096,1152,vista);
  vistaTex.wrapS=T.RepeatWrapping;vistaTex.repeat.x=2;
  const backdrop=mesh(new T.CylinderGeometry(17,17,13,48,1,true),
    new T.MeshBasicMaterial({map:vistaTex,side:T.BackSide}),0,3.4,0);
  backdrop.rotation.y=Math.PI*.72;
  scene.background=new T.Color(0xffe0ae);
  mesh(new T.PlaneGeometry(52,26),basic(0xffffff,paint(2048,1024,ground)),0,0,0).rotation.x=-Math.PI/2;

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
  mesh(new T.CylinderGeometry(.035,.045,4.8,10),lambert(0xd8d2c2),0,2.4,-4.7);
  const flagTex=paint(256,160,c=>{
    c.fillStyle="#c94f42";c.fillRect(0,0,256,80);
    c.fillStyle="#f7f2e2";c.fillRect(0,80,256,80);
  });
  const flag=mesh(new T.PlaneGeometry(1.25,.78,12,1),
    new T.MeshBasicMaterial({map:flagTex,side:T.DoubleSide}),.65,4.35,-4.7);
  const flagBase=flag.geometry.attributes.position.array.slice();

  const soft=paint(128,128,c=>{
    const g=c.createRadialGradient(64,64,0,64,64,64);
    g.addColorStop(0,"#3d2c14b5");g.addColorStop(1,"#3d2c1400");c.fillStyle=g;c.fillRect(0,0,128,128);
  });
  // Bayangan blob: 2 aktor x (kaki L, kaki R, badan).
  const shadows=Array.from({length:6},(_,i)=>{
    const shadow=mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:soft,transparent:true,depthWrite:false}),0,.006,0);
    shadow.rotation.x=-Math.PI/2;
    shadow.scale.set(i%3===2?2.4:.8,i%3===2?1.3:.64,1);
    return shadow;
  });
  const dust=Array.from({length:36},(_,i)=>{
    const mote=mesh(new T.SphereGeometry(1,7,4),basic(i%3?0xffe9b8:0xd8c491),0,0,0);
    mote.scale.set(.05,.018,.009);return mote;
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
