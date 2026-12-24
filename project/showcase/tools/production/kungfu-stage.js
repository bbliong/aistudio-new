import * as T from "three";

function paint(w,h,draw){
  const c=document.createElement("canvas");
  c.width=w;c.height=h;
  draw(c.getContext("2d"),w,h);
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
  tex.anisotropy=4;
  return tex;
}
function vista(c,w,h){
  const grad=c.createLinearGradient(0,0,0,h*.62);
  for(const [y,color] of [[0,"#559899"],[.48,"#b3dfce"],[.78,"#ffe2ad"],[1,"#ffd3a4"]])grad.addColorStop(y,color);
  c.fillStyle=grad;c.fillRect(0,0,w,h);
  const oval=(x,y,r,b,color)=>{
    c.fillStyle=color;c.beginPath();c.ellipse(x,y,r,b,0,0,Math.PI*2);c.fill();
  };
  for(const r of [198,162,126,98])oval(1790,502,r,r,r===98?"#fffbe1":"#fff7ca3a");
  for(let i=0;i<100;i++)oval((731*i)%w,360+Math.sin(i*46)*124,32+44*(i%4),3+i%9,"#fff6da68");
  for(let layer=0;layer<3;layer++){
    for(let i=0;i<26;i++){
      const x=i*184-87*layer,y=565+layer*116+Math.sin(7.2*i+layer)*86+Math.cos(i*16)*50;
      c.fillStyle=["#accabc","#79b4a6","#488e83"][layer];
      c.beginPath();c.moveTo(x-288,h);
      c.bezierCurveTo(x-123,y+263,x-108,y,x,y);
      c.bezierCurveTo(x+98,y,x+143,y+300,x+345,h);c.fill();
      for(let j=0;j<11;j++)oval(x-48+10*j,y+12-(j%3)*4,13,7+j%9,c.fillStyle);
      c.fillStyle="#fff9c92a";c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x-63,y+47,x-72,y+155);c.lineTo(x-122,y+203);c.quadraticCurveTo(x-93,y+13,x,y);c.fill();
    }
    for(let i=0;i<48;i++)oval(699*i%w,670+layer*122+Math.sin(i*37)*44,70+27*(i%6),6+i%10,"#fff9e239");
    if(layer===1){
      for(const x of [1180,2490,3350]){
        c.fillStyle="#568c81";
        c.beginPath();c.moveTo(x-172,948);c.quadraticCurveTo(x-92,618,x,618);c.quadraticCurveTo(x+99,618,x+203,948);c.fill();
        c.fillRect(x-2,414,4,105);
        for(let i=0;i<4;i++){
          const y=449+43*i,r=48+i*12;
          c.fillRect(x-r*.5,y+19,r,78);
          c.beginPath();c.moveTo(x,y-15);c.quadraticCurveTo(x+r*.48,y+23,x+r,y+10);
          c.quadraticCurveTo(x+r*.83,y+36,x,y+35);c.quadraticCurveTo(x-r*.83,y+36,x-r,y+10);
          c.quadraticCurveTo(x-r*.48,y+23,x,y-15);c.fill();
        }
      }
    }
  }
}
function floor(c,w,h){
  for(let i=0;i<32;i++){
    c.fillStyle=["#daa076","#dfa981","#e7af7d","#e3a478"][i%4];c.fillRect(0,i*64,w,64);
    c.fillStyle="#ae7055";c.fillRect(0,i*64,w,2);c.fillRect((i*499)%w,i*64,2,64);
    c.fillStyle="#ffe1ac";c.fillRect(0,i*64+2,w,2);
    for(let j=0;j<32;j++){
      c.fillStyle=j%2?"#96462015":"#fff5b12a";
      c.beginPath();c.ellipse((i*157+j*789)%w,i*64+(j*17)%60,20+19*(j%5),1,0,0,Math.PI*2);c.fill();
    }
  }
  c.translate(w/2,h/2);
  for(const [r,width] of [[296,3],[280,14],[262,2],[217,3]]){
    c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.lineWidth=width;c.strokeStyle="#ffe3a6";c.stroke();
  }
  for(let i=0;i<32;i++){
    c.rotate(Math.PI/16);c.fillStyle="#ffdda8";c.fillRect(-2,228,4,i%4?13:24);
  }
}
export function stage(scene){
  const basic=(color,map)=>new T.MeshBasicMaterial({color,map});
  const mesh=(geo,material,x,y,z,parent=scene)=>{
    const m=new T.Mesh(geo,material);parent.add(m);m.position.set(x,y,z);return m;
  };
  const box=(x,y,z,w,h,d,col)=>mesh(new T.BoxGeometry(w,h,d),basic(col),x,y,z);
  const backdrop=mesh(new T.PlaneGeometry(50,14,80,2),basic(0xffffff,paint(4096,1152,vista)),0,2,-11);
  const strip=backdrop.geometry.attributes.position;
  for(let i=0;i<strip.count;i++){
    const angle=strip.getX(i)/14;
    if(strip.getY(i)>6)strip.setY(i,12);
    strip.setX(i,14*Math.sin(angle));
    strip.setZ(i,11-14*Math.cos(angle));
  }
  backdrop.geometry.computeBoundingSphere();
  scene.background=new T.Color(0xffdbad);
  const deck=paint(2048,2048,floor);
  deck.wrapS=T.ClampToEdgeWrapping;
  deck.repeat.x=3;
  deck.offset.x=-1;
  mesh(new T.PlaneGeometry(48,16),basic(0xffffff,deck),0,0,0).rotation.x=-Math.PI/2;
  for(const [y,h,col] of [[.1,.2,0x8b4140],[.55,.13,0xab5041],[.63,.04,0xffb168],[.26,.06,0xd97249]])box(0,y,-3.31,48,h,.17,col);
  for(let i=-36;i<=36;i++)box(i*.38,.35,-3.31,.074,.44,.09,0xb85d4b);
  const lanterns=[];
  for(const x of [-12,-10,-8,-5.7,-3.07,3.07,5.7,8,10,12]){
    const z=-2.93;
    for(const [r,y,h,col] of [[.19,2.04,4.08,0xb54b39],[.25,.16,.32,0x57373b],[.23,.35,.085,0xf2af58],[.21,.47,.06,0x723636],[.26,3.82,.16,0x793138],[.24,3.71,.06,0xffbf69]]){
      mesh(new T.CylinderGeometry(r,r,h,20),new T.MeshLambertMaterial({color:col}),x,y,z);
    }
    const lamp=new T.Group();scene.add(lamp);lamp.position.set(x-Math.sign(x)*.61,4,z);lanterns.push(lamp);
    const shade=mesh(new T.SphereGeometry(.3,32,20),new T.MeshLambertMaterial({color:0xff572c,emissive:0xa72512}),0,-1.02,0,lamp);shade.scale.y=1.31;
    for(let j=-3;j<=3;j++)mesh(new T.CylinderGeometry(.304*Math.sqrt(1-(j*.25)**2),.304*Math.sqrt(1-(j*.25)**2),.018,28),basic(j===0?0xffcb72:0xd84421),0,-1.02+j*.098,0,lamp);
    for(const [y,r,h,col] of [[-.3,.012,.64,0x582627],[-.64,.123,.08,0xffc267],[-1.4,.122,.08,0xffc267],[-1.56,.039,.28,0xc43a24]])
      mesh(new T.CylinderGeometry(r,r,h,12),basic(col),0,y,0,lamp);
  }
  box(0,4.44,-2.91,48,.33,1.17,0x373842);box(0,4.14,-2.9,48,.35,.5,0x723435);box(0,3.95,-2.9,48,.054,.54,0xffb653);
  const soft=paint(128,128,c=>{
    const g=c.createRadialGradient(64,64,0,64,64,64);
    g.addColorStop(0,"#5e2119b5");g.addColorStop(1,"#9b421900");c.fillStyle=g;c.fillRect(0,0,128,128);
  });
  const shadows=["L","R","body"].map((_,i)=>{
    const shadow=mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:soft,transparent:true,depthWrite:false}),0,.006,0);
    shadow.rotation.x=-Math.PI/2;shadow.scale.set(i===2?2.6:.84,i===2?1.39:.68,1);return shadow;
  });
  const leaves=Array.from({length:51},(_,i)=>{
    const leaf=mesh(new T.SphereGeometry(1,7,4),basic([0xf79052,0xffce5e,0x9bb85f,0xffeda2][i%4]),0,0,0);
    leaf.scale.set(.065,.021,.009);return leaf;
  });
  return (t,state)=>{
    const {feet,frame,stress}=state;
    for(const [i,p] of [feet.L,feet.R].entries()){
      shadows[i].position.set(p.x,.008,p.z+.095);
      shadows[i].material.opacity=Math.max(.14,1-6*(p.y-.21));
    }
    shadows[2].position.set(frame.hipsOffset[0],.004,frame.hipsOffset[2]-.12);shadows[2].material.opacity=.65;
    lanterns.forEach((l,i)=>l.rotation.z=.05*Math.sin(t*1.9+i)+.08*stress);
    const gust=6*T.MathUtils.smootherstep(t,20.6,21.37)+7*T.MathUtils.smootherstep(t,38.1,40);
    leaves.forEach((l,i)=>{
      l.position.set(6-((i*42.47+t*(.38+i%5*.144)+gust)%12),4.4-((i*2.21+t*.31)%4.34)+.12*Math.cos(t*2+i),-3.8+(i*1.39)%5.3);
      l.rotation.set(i+t*2,i+Math.cos(t),t*1.3+i);
    });
  };
}
