import * as T from "three";

// Lapangan latihan pagi: rumput + jalur pasir, dinding karung pasir di depan,
// papan target, tenda, tiang bendera, peti dan ban bekas di latar.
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
  // Jalur pasir latihan di tengah.
  c.fillStyle="#d9bd8a";c.fillRect(w*.34,0,w*.32,h);
  for(let i=0;i<900;i++){
    c.fillStyle=["#cbb07e","#e6cb9c","#d2b586"][i%3];
    c.fillRect(w*.34+((i*521)%(w*.32)),(i*271)%h,4,2);
  }
  c.fillStyle="#f4ead2";
  c.fillRect(w*.34,0,6,h);c.fillRect(w*.66-6,0,6,h);
  for(let i=0;i<8;i++)c.fillRect(w*.34,i*h/8,w*.32,5);
}
export function stage(scene){
  const basic=(color,map)=>new T.MeshBasicMaterial({color,map});
  const lambert=color=>new T.MeshLambertMaterial({color});
  const mesh=(geo,material,x,y,z,parent=scene)=>{
    const m=new T.Mesh(geo,material);parent.add(m);m.position.set(x,y,z);return m;
  };
  const box=(x,y,z,w,h,d,col,parent)=>mesh(new T.BoxGeometry(w,h,d),lambert(col),x,y,z,parent);
  const backdrop=mesh(new T.PlaneGeometry(50,14,80,2),basic(0xffffff,paint(4096,1152,vista)),0,2,-11);
  const strip=backdrop.geometry.attributes.position;
  for(let i=0;i<strip.count;i++){
    const angle=strip.getX(i)/14;
    if(strip.getY(i)>6)strip.setY(i,12);
    strip.setX(i,14*Math.sin(angle));
    strip.setZ(i,11-14*Math.cos(angle));
  }
  backdrop.geometry.computeBoundingSphere();
  scene.background=new T.Color(0xffe0ae);
  const deck=paint(2048,2048,ground);
  deck.repeat.x=3;deck.offset.x=-1;
  mesh(new T.PlaneGeometry(48,16),basic(0xffffff,deck),0,0,0).rotation.x=-Math.PI/2;

  // Dinding karung pasir (penghalang) di depan pemeran.
  const bagGeo=new T.SphereGeometry(1,14,10);
  const bagCols=[0xb59a68,0xa98f5e,0xc0a574,0x9d8557];
  for(let row=0;row<3;row++){
    for(let i=-7;i<=7;i++){
      const bag=mesh(bagGeo,lambert(bagCols[(i+row*3+20)%4]),
        i*.34+(row%2)*.17,.12+row*.17,1.28+((i*7+row)%3-1)*.02);
      bag.scale.set(.21,.11,.15);
      bag.rotation.y=((i*13+row*7)%5-2)*.09;
    }
  }
  // Peti amunisi + ban bekas di sisi penghalang.
  for(const [x,y,z,r] of [[-2.85,.24,.72,.12],[-2.8,.72,.7,-.08],[2.9,.24,.66,-.1]]){
    const crate=box(x,y,z,.86,.46,.56,0x6d7a4a);crate.rotation.y=r;
    const lid=box(x,y+.25,z,.9,.06,.6,0x59663c);lid.rotation.y=r;
  }
  for(let i=0;i<3;i++){
    const tire=mesh(new T.TorusGeometry(.34,.13,10,22),lambert(0x33383c),3.55,.16+i*.27,-.4);
    tire.rotation.x=Math.PI/2;
  }
  // Papan target latihan.
  const targets=[];
  for(const x of [-3.6,3.7]){
    const g=new T.Group();scene.add(g);g.position.set(x,0,-2.7);g.rotation.y=x<0?.32:-.32;
    box(-.34,.55,0,.09,1.1,.09,0x7a5c3e,g);box(.34,.55,0,.09,1.1,.09,0x7a5c3e,g);
    const board=mesh(new T.CylinderGeometry(.52,.52,.07,28),lambert(0xf2e8d2),0,1.42,0,g);
    board.rotation.x=Math.PI/2;
    for(const [r,col] of [[.4,0x3c4a63],[.27,0xf2e8d2],[.15,0xc94f42],[.06,0xf2e8d2]]){
      const ring=mesh(new T.CylinderGeometry(r,r,.085,28),lambert(col),0,1.42,.004,g);
      ring.rotation.x=Math.PI/2;
    }
    targets.push(g);
  }
  // Tenda latihan di latar.
  for(const [x,z,s] of [[-5.6,-4.2,1],[5.9,-4.6,.85]]){
    const tent=new T.Group();scene.add(tent);tent.position.set(x,0,z);tent.scale.setScalar(s);
    const roof=mesh(new T.ConeGeometry(1.7,1.5,4),lambert(0x66784c),0,1.25,0,tent);
    roof.rotation.y=Math.PI/4;roof.scale.z=.72;
    box(0,.5,0,2.15,1,1.5,0x75875a,tent);
    box(0,.48,.76,.62,.96,.04,0x46543a,tent);
  }
  // Tiang bendera + bendera berkibar.
  mesh(new T.CylinderGeometry(.035,.045,4.6,10),lambert(0xd8d2c2),-4.4,2.3,-3.4);
  const flagTex=paint(256,160,c=>{
    c.fillStyle="#c94f42";c.fillRect(0,0,256,80);
    c.fillStyle="#f7f2e2";c.fillRect(0,80,256,80);
  });
  const flag=mesh(new T.PlaneGeometry(1.15,.72,12,1),
    new T.MeshBasicMaterial({map:flagTex,side:T.DoubleSide}),-3.8,4.18,-3.4);
  const flagBase=flag.geometry.attributes.position.array.slice();
  // Pagar kayu latar.
  for(let i=-16;i<=16;i++)box(i*.62,.42,-4.9,.09,.84,.07,0x8a6a48);
  box(0,.68,-4.9,20,.09,.06,0x96754f);box(0,.3,-4.9,20,.09,.06,0x96754f);

  const soft=paint(128,128,c=>{
    const g=c.createRadialGradient(64,64,0,64,64,64);
    g.addColorStop(0,"#3d2c14b5");g.addColorStop(1,"#3d2c1400");c.fillStyle=g;c.fillRect(0,0,128,128);
  });
  const shadows=["L","R","body"].map((_,i)=>{
    const shadow=mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:soft,transparent:true,depthWrite:false}),0,.006,0);
    shadow.rotation.x=-Math.PI/2;shadow.scale.set(i===2?2.6:.84,i===2?1.39:.68,1);return shadow;
  });
  const dust=Array.from({length:42},(_,i)=>{
    const mote=mesh(new T.SphereGeometry(1,7,4),basic(i%3?0xffe9b8:0xd8c491),0,0,0);
    mote.scale.set(.05,.018,.009);return mote;
  });
  return (t,state)=>{
    const {feet,frame,stress}=state;
    for(const [i,p] of [feet.L,feet.R].entries()){
      shadows[i].position.set(p.x,.008,p.z+.095);
      shadows[i].material.opacity=Math.max(.14,1-6*(p.y-.21));
    }
    shadows[2].position.set(frame.hipsOffset[0],.004,frame.hipsOffset[2]-.12);
    shadows[2].material.opacity=.6;
    const pos=flag.geometry.attributes.position;
    for(let i=0;i<pos.count;i++){
      const x=flagBase[i*3];
      pos.setZ(i,.09*Math.sin(t*5+x*4.2)*(.2+x));
    }
    pos.needsUpdate=true;
    targets.forEach((g,i)=>{g.rotation.z=.012*Math.sin(t*1.7+i*2)+.05*stress*Math.sin(t*23+i);});
    const gust=5*T.MathUtils.smootherstep(t,20.3,21.1)+4*T.MathUtils.smootherstep(t,39,40);
    dust.forEach((m,i)=>{
      m.position.set(6-((i*37.7+t*(.3+i%5*.12)+gust)%12),
        2.6-((i*1.93+t*.24)%2.5)+.1*Math.cos(t*2+i),-3.4+(i*1.31)%5.2);
      m.rotation.set(i+t*2,i+Math.cos(t),t*1.3+i);
    });
  };
}
