import * as T from "three";

// Ruang tunggu keberangkatan bandara prosedural, golden hour: jendela kaca
// besar di dinding belakang (langit senja + matahari rendah + siluet pesawat
// di landasan), papan jadwal penerbangan gantung, pintu gerbang 7 di kanan
// belakang, deretan kursi tunggu, kolom, lampu gantung, tanaman pot, tiang
// antrean, debu cahaya melayang dan ornamen bokeh hangat di latar.
function rng(seed){let s=seed>>>0;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};}
function paint(w,h,draw){
  const c=document.createElement("canvas");c.width=w;c.height=h;
  draw(c.getContext("2d"),w,h);
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  return tex;
}
export function airportStage(scene){
  const rand=rng(20261225);
  scene.fog=new T.Fog(0xe8c9a0,14,38);
  scene.background=new T.Color(0xf2c184);
  const std=(color,rough=.85,metal=0)=>new T.MeshStandardMaterial({color,roughness:rough,metalness:metal});
  const mesh=(geo,mat,x,y,z,parent=scene)=>{const m=new T.Mesh(geo,mat);m.position.set(x,y,z);parent.add(m);return m;};
  const box=(w,h,d,mat,x,y,z,parent=scene)=>mesh(new T.BoxGeometry(w,h,d),mat,x,y,z,parent);

  // Lantai terminal mengkilap hangat dengan ubin besar + pantulan semu senja.
  const floorTex=paint(1024,1024,(c,w,h)=>{
    c.fillStyle="#cbb59a";c.fillRect(0,0,w,h);
    for(let i=0;i<4;i++)for(let j=0;j<4;j++){
      c.fillStyle=["#d3bda1","#c6ae92","#dcc7ab","#cdb398"][(i+j)%4];
      c.fillRect(i*256+3,j*256+3,250,250);
    }
    c.strokeStyle="rgba(120,95,70,.55)";c.lineWidth=5;
    for(let i=0;i<=4;i++){c.beginPath();c.moveTo(i*256,0);c.lineTo(i*256,h);c.stroke();
      c.beginPath();c.moveTo(0,i*256);c.lineTo(w,i*256);c.stroke();}
    for(let i=0;i<900;i++){c.fillStyle=`rgba(255,240,215,${rand()*.16})`;
      c.fillRect(rand()*w,rand()*h,3,2);}
  });
  floorTex.wrapS=floorTex.wrapT=T.RepeatWrapping;floorTex.repeat.set(6,4);
  const floor=mesh(new T.PlaneGeometry(34,20),
    new T.MeshStandardMaterial({map:floorTex,roughness:.32,metalness:.12}),0,0,1);
  floor.rotation.x=-Math.PI/2;
  // Karpet jalur ke gerbang.
  const carpet=box(7.5,.025,1.5,std(0x7a4a52,.95),2.6,.013,-1.15);
  carpet.rotation.y=-.5;

  // Langit senja di luar jendela: gradien emas-merah muda, matahari rendah,
  // awan tipis, landasan + lampu landasan, siluet menara & pesawat jauh.
  const skyTex=paint(2048,1024,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,0,h);
    for(const [y,col] of [[0,"#626ea6"],[.32,"#cf7264"],[.55,"#f29a52"],[.72,"#ffc978"],[.78,"#dd8a58"],[1,"#7d5340"]])
      g.addColorStop(y,col);
    c.fillStyle=g;c.fillRect(0,0,w,h);
    const sun=c.createRadialGradient(w*.30,h*.66,10,w*.30,h*.66,420);
    sun.addColorStop(0,"rgba(255,246,214,.98)");sun.addColorStop(.18,"rgba(255,205,130,.85)");
    sun.addColorStop(1,"rgba(255,180,100,0)");
    c.fillStyle=sun;c.fillRect(0,0,w,h);
    c.fillStyle="#fff3d0";c.beginPath();c.arc(w*.30,h*.66,58,0,Math.PI*2);c.fill();
    for(let i=0;i<26;i++){ // awan senja berlapis
      c.fillStyle=`rgba(${240+rand()*15|0},${150+rand()*60|0},${130+rand()*40|0},${.16+rand()*.22})`;
      c.beginPath();c.ellipse(rand()*w,h*(.12+rand()*.45),120+rand()*340,10+rand()*22,0,0,Math.PI*2);c.fill();
    }
    c.fillStyle="#6b4a3e";c.fillRect(0,h*.78,w,h*.22); // landasan
    c.fillStyle="#7d5847";c.fillRect(0,h*.78,w,10);
    for(let i=0;i<40;i++){c.fillStyle=i%2?"#ffd98a":"#fff3c4";
      c.beginPath();c.arc(30+i*(w-60)/39,h*.815,5,0,Math.PI*2);c.fill();}
    c.fillStyle="rgba(70,45,50,.85)"; // menara kontrol jauh
    c.fillRect(w*.86,h*.40,26,h*.38);c.fillRect(w*.86-26,h*.36,78,34);
    c.fillStyle="rgba(90,55,55,.5)";
    c.beginPath();c.moveTo(0,h*.78);c.lineTo(w*.22,h*.70);c.lineTo(w*.45,h*.78);c.closePath();c.fill();
  });
  mesh(new T.PlaneGeometry(46,16),new T.MeshBasicMaterial({map:skyTex,fog:false}),0,4.6,-11);

  // Siluet pesawat di landasan yang perlahan bergerak / lepas landas di akhir.
  const plane=new T.Group();scene.add(plane);
  const planeMat=new T.MeshBasicMaterial({color:0x5a3d44,fog:false});
  const fus=mesh(new T.CapsuleGeometry(.32,3.4,4,10),planeMat,0,0,0,plane);
  fus.rotation.z=Math.PI/2;
  const wing=box(1.15,.07,2.6,planeMat,-.15,-.12,0,plane);wing.rotation.y=.25;
  const tail=box(.75,.85,.07,planeMat,-2.0,.48,0,plane);tail.rotation.z=.35;
  box(.8,.06,1.15,planeMat,-2.0,.12,0,plane);
  plane.position.set(-6.5,1.0,-8.8);plane.scale.setScalar(.82);

  // Dinding jendela kaca besar: kusen + mullion + kaca hangat tembus pandang.
  const frameMat=std(0x4a4038,.6,.35);
  const glassMat=new T.MeshStandardMaterial({color:0xffd9a8,transparent:true,opacity:.14,
    roughness:.08,metalness:.2,side:T.DoubleSide,depthWrite:false});
  const wallZ=-4.6;
  box(19,.5,.3,frameMat,0,5.05,wallZ);          // balok atas
  box(19,.35,.3,frameMat,0,.17,wallZ);          // ambang bawah
  for(let i=0;i<=8;i++)box(.16,4.7,.22,frameMat,-8.8+i*2.2,2.6,wallZ);
  box(19,.14,.2,frameMat,0,3.55,wallZ);
  const glass=mesh(new T.PlaneGeometry(19,4.7),glassMat,0,2.6,wallZ-.06);
  // Dinding samping krem + kolom.
  const wallMat=std(0xe6d3b8,.95);
  const sideL=box(.3,5.4,13,wallMat,-9.2,2.7,.5);
  const sideR=box(.3,5.4,13,wallMat,9.2,2.7,.5);
  for(const x of[-6.2,6.2]){
    const col=mesh(new T.CylinderGeometry(.34,.38,5.3,18),std(0xdcc6a6,.8),x,2.65,-1.6);
    mesh(new T.CylinderGeometry(.46,.5,.22,18),frameMat,x,.11,-1.6);
  }
  // Plafon + balok + lampu gantung hangat.
  box(19,.25,13,std(0xf0e2cc,.95),0,5.45,.5);
  const lampMat=new T.MeshBasicMaterial({color:0xffe3ae});
  const lamps=[];
  for(let i=0;i<5;i++){
    const x=-6.4+i*3.2;
    box(.14,.16,10,frameMat,x,5.28,.5);
    for(const z of[-2.2,1.4]){
      mesh(new T.CylinderGeometry(.025,.025,.85,8),frameMat,x,4.9,z);
      const bulb=mesh(new T.SphereGeometry(.17,16,12),lampMat,x,4.42,z);
      bulb.scale.y=.78;lamps.push(bulb);
      const shade=mesh(new T.CylinderGeometry(.07,.30,.24,16,1,true),std(0x8a6a4a,.5,.4),x,4.58,z);
      shade.material.side=T.DoubleSide;
    }
  }

  // Papan jadwal penerbangan gantung (kiri belakang, yang dilirik A).
  const boardTex=paint(1024,640,(c,w,h)=>{
    c.fillStyle="#14202e";c.fillRect(0,0,w,h);
    c.fillStyle="#f7b267";c.font="bold 58px system-ui,sans-serif";
    c.fillText("KEBERANGKATAN",36,74);
    c.fillStyle="#9fd8e8";c.font="34px system-ui,sans-serif";
    c.fillText("DEPARTURES",40,122);
    c.textAlign="right";c.fillStyle="#ffd9a0";c.font="bold 52px monospace";
    c.fillText("17:42",w-36,78);c.textAlign="left";
    const rows=[
      ["GA 402","TOKYO","17:55","BOARDING","#7ee787"],
      ["ID 651","SINGAPURA","18:10","TEPAT WAKTU","#cfe6f5"],
      ["QZ 812","KUALA LUMPUR","18:25","TEPAT WAKTU","#cfe6f5"],
      ["JT 077","DENPASAR","18:40","GERBANG 9","#ffd9a0"],
      ["GA 918","SEOUL","19:05","TEPAT WAKTU","#cfe6f5"],
    ];
    rows.forEach((r,i)=>{
      const y=196+i*86;
      if(i%2===0){c.fillStyle="rgba(255,255,255,.06)";c.fillRect(20,y-52,w-40,72);}
      c.font="bold 40px monospace";c.fillStyle="#fff3d0";c.fillText(r[0],40,y);
      c.font="36px system-ui,sans-serif";c.fillStyle="#e8f2f8";c.fillText(r[1],285,y);
      c.font="bold 38px monospace";c.fillText(r[2],585,y);
      c.font="bold 31px system-ui,sans-serif";c.fillStyle=r[4];
      c.textAlign="right";c.fillText(r[3],w-36,y);c.textAlign="left";
    });
  });
  const board=new T.Group();board.position.set(-3.1,3.35,-3.55);board.rotation.y=.10;scene.add(board);
  box(3.1,1.95,.12,std(0x2a2f36,.5,.4),0,0,0,board);
  const boardFace=mesh(new T.PlaneGeometry(2.92,1.78),
    new T.MeshBasicMaterial({map:boardTex}),0,0,.07,board);
  for(const x of[-1.25,1.25])mesh(new T.CylinderGeometry(.03,.03,1.15,8),frameMat,x,1.5,0,board);

  // Pintu gerbang 7 (kanan belakang, tujuan A berjalan).
  const gate=new T.Group();gate.position.set(4.35,0,-4.35);scene.add(gate);
  box(2.5,3.3,.28,std(0xd9c4a4,.9),0,1.65,0,gate);
  box(1.7,2.65,.16,std(0x3d4a55,.35,.3),0,1.33,.10,gate);
  const doorGlass=mesh(new T.PlaneGeometry(1.45,2.35),
    new T.MeshStandardMaterial({color:0xffc98a,transparent:true,opacity:.5,roughness:.1,metalness:.2,depthWrite:false}),
    0,1.35,.20,gate);
  box(.06,2.35,.05,frameMat,0,1.35,.22,gate);
  const signTex=paint(1024,256,(c,w,h)=>{
    c.fillStyle="#17384a";c.fillRect(0,0,w,h);
    c.fillStyle="#ffd9a0";c.font="bold 104px system-ui,sans-serif";
    c.fillText("GERBANG 7",44,118);
    c.fillStyle="#7ee787";c.font="bold 72px system-ui,sans-serif";
    c.fillText("GATE 7 · BOARDING",44,212);
    c.fillStyle="#f7b267";c.beginPath();
    c.moveTo(w-150,58);c.lineTo(w-58,128);c.lineTo(w-150,198);c.closePath();c.fill();
  });
  box(2.7,.72,.14,std(0x2a2f36,.5,.4),0,3.55,.12,gate);
  mesh(new T.PlaneGeometry(2.56,.62),new T.MeshBasicMaterial({map:signTex}),0,3.55,.20,gate);
  // Tiang antrean + tali beludru menuju gerbang.
  const postMat=std(0xb08d57,.35,.7),ropeMat=std(0x7a3a4a,.9);
  for(const [x,z] of [[2.9,-2.5],[4.0,-2.75],[5.1,-2.5]]){
    mesh(new T.CylinderGeometry(.045,.045,.92,10),postMat,x,.46,z);
    mesh(new T.SphereGeometry(.075,12,10),postMat,x,.95,z);
    mesh(new T.CylinderGeometry(.17,.19,.05,14),postMat,x,.025,z);
  }
  for(const [x1,z1,x2,z2] of [[2.9,-2.5,4.0,-2.75],[4.0,-2.75,5.1,-2.5]]){
    const mid=new T.Vector3((x1+x2)/2,.72,(z1+z2)/2);
    const curve=new T.QuadraticBezierCurve3(
      new T.Vector3(x1,.92,z1),mid,new T.Vector3(x2,.92,z2));
    mesh(new T.TubeGeometry(curve,16,.035,8),ropeMat,0,0,0);
  }

  // Deretan kursi tunggu (kiri & kanan, tidak menutupi aktor di tengah).
  const seatMat=std(0x4a6a7a,.65),seatMat2=std(0xc46a4a,.65),legMat=std(0x6a6a72,.4,.6);
  function seatRow(x,z,rotY,n,mat){
    const g=new T.Group();g.position.set(x,0,z);g.rotation.y=rotY;scene.add(g);
    box(n*.78,.09,.12,legMat,0,.42,-.26,g);
    for(let i=0;i<n;i++){
      const sx=(i-(n-1)/2)*.78;
      const seat=box(.68,.10,.58,mat,sx,.47,0,g);seat.rotation.x=.06;
      const back=box(.68,.72,.10,mat,sx,.92,-.30,g);back.rotation.x=-.14;
      box(.07,.44,.07,legMat,sx-.28,.22,.20,g);
      box(.07,.44,.07,legMat,sx+.28,.22,.20,g);
    }
    return g;
  }
  seatRow(-4.6,-3.3,0,5,seatMat);
  seatRow(6.9,-3.3,0,3,seatMat2);
  seatRow(-5.4,2.9,Math.PI,4,seatMat2);
  seatRow(5.6,3.1,Math.PI,4,seatMat);

  // Tanaman pot + koper-koper lain yang menunggu (latar, bukan milik A).
  const leafMat=std(0x4a7a4a,.9),potMat=std(0xa85f3f,.85);
  for(const [x,z,s] of [[-6.9,-3.6,1],[7.6,-1.2,1.15],[-7.4,1.6,.9]]){
    mesh(new T.CylinderGeometry(.34*s,.26*s,.55*s,14),potMat,x,.28*s,z);
    for(let i=0;i<7;i++){
      const leaf=mesh(new T.ConeGeometry(.13*s,.95*s,7),leafMat,
        x+Math.cos(i*2.4)*.20*s,(.85+rand()*.3)*s,z+Math.sin(i*2.4)*.20*s);
      leaf.rotation.set(Math.sin(i*2.4)*.45,0,Math.cos(i*2.4)*.45);
    }
  }
  function spareSuitcase(x,z,rotY,color){
    const g=new T.Group();g.position.set(x,0,z);g.rotation.y=rotY;scene.add(g);
    box(.52,.74,.24,std(color,.55),0,.42,0,g);
    box(.54,.08,.26,std(0x3a3230,.6),0,.62,0,g);
    mesh(new T.CylinderGeometry(.035,.035,.3,8),legMat,-.13,.92,0,g);
    mesh(new T.CylinderGeometry(.035,.035,.3,8),legMat,.13,.92,0,g);
    box(.34,.05,.06,legMat,0,1.08,0,g);
    for(const sx of[-.18,.18])for(const sz of[-.08,.08]){
      const wheel=mesh(new T.CylinderGeometry(.055,.055,.04,12),std(0x2a2a2e,.6),sx,.055,sz,g);
      wheel.rotation.z=Math.PI/2;
    }
  }
  spareSuitcase(-3.4,-2.75,.4,0x4a7a9a);
  spareSuitcase(6.15,-2.8,-.3,0x9a4a5a);
  spareSuitcase(-4.9,2.35,2.8,0x5a8a6a);

  // Berkas cahaya senja miring dari jendela + bokeh ornamen latar.
  const beamMat=new T.MeshBasicMaterial({color:0xffc98a,transparent:true,opacity:.10,
    blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide});
  for(const x of[-4.5,-1.5,1.5]){
    const beam=mesh(new T.PlaneGeometry(2.4,7.5),beamMat,x,2.2,-1.9);
    beam.rotation.set(.62,.12,.18);
  }
  const bokeh=[];
  const bokehTex=paint(128,128,(c,w,h)=>{
    const g=c.createRadialGradient(64,64,4,64,64,62);
    g.addColorStop(0,"rgba(255,230,190,.95)");g.addColorStop(.7,"rgba(255,190,120,.35)");
    g.addColorStop(1,"rgba(255,180,110,0)");
    c.fillStyle=g;c.fillRect(0,0,w,h);
  });
  for(let i=0;i<26;i++){
    const sp=new T.Sprite(new T.SpriteMaterial({map:bokehTex,transparent:true,
      opacity:.16+rand()*.3,depthWrite:false,blending:T.AdditiveBlending}));
    const side=rand()<.5?-1:1;
    sp.position.set(side*(2.6+rand()*5.6),.7+rand()*3.6,-3.9+rand()*2.4);
    const s=.28+rand()*.75;sp.scale.set(s,s,1);
    sp.userData={baseY:sp.position.y,phase:rand()*6.28,speed:.25+rand()*.5};
    scene.add(sp);bokeh.push(sp);
  }
  // Debu cahaya melayang di berkas senja.
  const dustCount=240,dustPos=new Float32Array(dustCount*3),dustSeed=[];
  for(let i=0;i<dustCount;i++){
    dustPos[i*3]=-6+rand()*12;dustPos[i*3+1]=.3+rand()*3.8;dustPos[i*3+2]=-4+rand()*6;
    dustSeed.push(rand()*6.28);
  }
  const dustGeo=new T.BufferGeometry();
  dustGeo.setAttribute("position",new T.BufferAttribute(dustPos,3));
  const dustBase=dustPos.slice();
  const dust=new T.Points(dustGeo,new T.PointsMaterial({color:0xffe0b0,size:.035,
    transparent:true,opacity:.55,depthWrite:false,blending:T.AdditiveBlending}));
  scene.add(dust);

  return function animate(t){
    // Pesawat jauh perlahan meluncur, lalu terangkat saat perpisahan akhir.
    const taxi=T.MathUtils.smoothstep(t,0,62);
    const takeoff=T.MathUtils.smoothstep(t,62,76);
    plane.position.x=-6.5+taxi*3.6+takeoff*6.0;
    plane.position.y=1.0+takeoff*takeoff*1.7;
    plane.rotation.z=takeoff*.16;
    // Status BOARDING di papan berdenyut halus (emissive semu via skala cahaya).
    boardFace.material.color.setScalar(.94+.06*Math.sin(t*2.4));
    lamps.forEach((bulb,i)=>{bulb.material=lampMat;});
    for(const sp of bokeh){
      sp.position.y=sp.userData.baseY+.14*Math.sin(t*sp.userData.speed+sp.userData.phase);
      sp.material.opacity=.22+.14*Math.sin(t*.7+sp.userData.phase);
    }
    const pos=dustGeo.attributes.position;
    for(let i=0;i<dustCount;i++){
      pos.array[i*3]=dustBase[i*3]+.12*Math.sin(t*.22+dustSeed[i]);
      pos.array[i*3+1]=dustBase[i*3+1]+.10*Math.sin(t*.3+dustSeed[i]*1.7);
    }
    pos.needsUpdate=true;
    glassMat.opacity=.12+.035*Math.sin(t*.5);
  };
}
