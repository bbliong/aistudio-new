import {BufferAttribute,CylinderGeometry,Group,Mesh,MeshStandardMaterial,SphereGeometry,TubeGeometry,QuadraticBezierCurve3,Vector3} from "three";

function beeParts(actor){
  const globe=new SphereGeometry(1,24,16);
  const cocoa=new MeshStandardMaterial({color:0x432636});
  const honey=new MeshStandardMaterial({color:0xffaf14});
  const glass=new MeshStandardMaterial({color:0x9aeaff,transparent:true,opacity:.76,depthWrite:false});
  const pearl=new MeshStandardMaterial({color:0xfffcda});
  function oval(parent,mat,x,y,z,a,b,c){
    const o=new Mesh(globe,mat);
    parent.add(o);o.position.set(x,y,z);o.scale.set(a,b,c);return o;
  }
  const parts=[-1,1].map(s=>{
    const stalk=new Group(),wing=new Group();
    actor.joints.get("Head")[0].add(stalk);
    actor.joints.get("Chest")[0].add(wing);
    stalk.position.set(s*.093,1.058,.12);
    const path=new QuadraticBezierCurve3(new Vector3(),new Vector3(s*.01,.19,.04),new Vector3(s*.128,.273,.1));
    stalk.add(new Mesh(new TubeGeometry(path,14,.019,8,false),cocoa));
    oval(stalk,honey,s*.128,.273,.1,.081,.079,.081);
    oval(stalk,pearl,s*.128-.023,.302,.169,.018,.017,.012);
    wing.position.set(s*.27,-.05,-.31);
    oval(wing,glass,s*.41,.15,0,.53,.207,.085).rotation.z=s*.43;
    oval(wing,glass,s*.35,-.163,0,.36,.16,.078).rotation.z=-s*.34;
    oval(wing,pearl,s*.735,.382,.038,.095,.022,.02).rotation.z=s*.2;
    return {s,wing,stalk};
  });
  return (visible,t)=>{
    for(const {s,wing,stalk} of parts){
      wing.visible=stalk.visible=visible;
      wing.rotation.y=s*(.34+.31*Math.sin(t*22));
      stalk.rotation.z=s*.105*Math.sin(t*6+s);
    }
  };
}


// Helm + ransel + kantong pinggang, menempel ke tulang kepala/dada/pinggul.
function armyParts(actor){
  const olive=new MeshStandardMaterial({color:0x55663c});
  const dark=new MeshStandardMaterial({color:0x3e4c2c});
  const khaki=new MeshStandardMaterial({color:0x8a7a52});
  const parts=[];
  const add=(joint,mesh,x,y,z)=>{const g=new Group();g.position.set(x,y,z);g.add(mesh);
    actor.joints.get(joint)[0].add(g);parts.push(g);return g;};
  // Helm baja: kubah + bibir lebar. Koordinat lokal mengikuti beeParts (kepala).
  const dome=new Mesh(new SphereGeometry(.52,28,14,0,Math.PI*2,0,Math.PI*.58),olive);
  dome.scale.set(1,.78,1.06);
  const brim=new Mesh(new CylinderGeometry(.58,.60,.04,28),dark);
  brim.position.y=-.10;brim.scale.z=1.06;
  const helmet=add("Head",dome,0,1.13,.02);helmet.add(brim);
  const strap=new Mesh(new CylinderGeometry(.535,.535,.06,28,1,true),khaki);
  strap.position.y=-.04;strap.scale.z=1.06;helmet.add(strap);
  // Ransel di punggung + gulungan alas tidur di atasnya.
  const pack=new Mesh(new SphereGeometry(1,20,14),olive);
  pack.scale.set(.37,.45,.24);
  const backpack=add("Chest",pack,0,.14,-.47);
  const roll=new Mesh(new CylinderGeometry(.14,.14,.64,14),khaki);
  roll.rotation.z=Math.PI/2;roll.position.y=.42;backpack.add(roll);
  const flap=new Mesh(new SphereGeometry(1,18,12),dark);
  flap.scale.set(.40,.30,.10);flap.position.set(0,.18,-.26);backpack.add(flap);
  // Kantong pinggang kiri-kanan.
  for(const side of [-1,1]){
    const pouch=new Mesh(new SphereGeometry(1,14,10),khaki);
    pouch.scale.set(.17,.20,.13);
    add("Hips",pouch,side*.52,-.06,.10);
  }
  return visible=>{for(const p of parts)p.visible=visible;};
}

// Bind-space tailoring keeps cuffs attached through morphs and joint rotation.
export function outfit(actor){
  let body;
  const bib=[];
  actor.scene.traverse(o=>{
    if(o.isSkinnedMesh&&o.name.startsWith("SM_Tubuh"))body=o;
    if(o.name.startsWith("SM_Rumbai"))bib.push(o);
  });
  if(!body)throw Error("Mesh tubuh Popo tidak ditemukan");
  const original=body.material, originalGeo=body.geometry;
  const fabric=original.clone(), geo=originalGeo.clone();
  const {position,skinWeight,skinIndex}=geo.attributes;
  const arms=new Float32Array(position.count);
  const sleeve=body.skeleton.bones.map(b=>/UpperArm|Forearm|Hand|Finger/.test(b.name));
  for(let i=0;i<arms.length;i++){
    for(let j=0;j<4;j++)if(sleeve[skinIndex.getComponent(i,j)])arms[i]+=skinWeight.getComponent(i,j);
  }
  geo.setAttribute("armZone",new BufferAttribute(arms,1));
  fabric.customProgramCacheKey=()=>"popo-mandarin-1";
  fabric.onBeforeCompile=shader=>{
    shader.vertexShader="attribute float armZone; varying vec4 tailoring;\n"+shader.vertexShader.replace("#include <begin_vertex>",`
      #include <begin_vertex>
      float edge=mix(.255,1.145,smoothstep(.12,.65,armZone));
      float dist=position.y-edge;
      tailoring=vec4(position,dist);
      float belt=1.-smoothstep(.046,.068,abs(position.y-.86));
      transformed+=normal*smoothstep(-.005,.015,dist)*(.026+.017*belt+.012*(1.-smoothstep(.01,.049,dist)));
    `);
    shader.fragmentShader="varying vec4 tailoring;\n"+shader.fragmentShader.replace("#include <color_fragment>",`
      #include <color_fragment>
      if(tailoring.w>0.){
        float x=abs(tailoring.x),y=tailoring.y,z=tailoring.z;
        vec3 ink=vec3(.026,.022,.045), gold=vec3(1.,.52,.073);
        float neck=y+.28*x;
        vec3 cloth=mix(vec3(.32,.009,.028),vec3(.64,.027,.045),smoothstep(.72,1.61,y));
        if(y<.76)cloth=ink;
        if(abs(y-.86)<.066||neck>1.59||tailoring.w<.057)cloth=ink;
        if(abs(abs(y-.86)-.057)<.006||abs(neck-1.59)<.009||abs(tailoring.w-.047)<.009||abs(tailoring.w-.012)<.005||abs(y-.768)<.009)cloth=gold;
        if(z>.19&&y>.93&&neck<1.6){
          if(x<.019)cloth=ink;
          if(x<.006)cloth=gold;
          float row=mod(y-1.01+.069,.138)-.069;
          float knot=min(length(vec2(max(x-.106,0.),row))-.011,length(vec2(x-.092,row))-.024);
          if(knot<.007)cloth=ink;
          if(knot<0.)cloth=gold*(.82-row*8.);
        }
        if(z>.19&&abs(y-.86)<.055&&x<.105){
          cloth=gold;
          if(x<.09&&abs(y-.86)<.042)cloth=ink;
          if(x+abs(y-.86)<.034)cloth=gold;
        }
        diffuseColor.rgb=cloth;
      }
    `).replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
      if(tailoring.w>0.) totalEmissiveRadiance*=.08;`);
  };
  let parts,gear;
  const bee=original.clone();
  bee.customProgramCacheKey=()=>"popo-bee-1";
  bee.onBeforeCompile=shader=>{
    fabric.onBeforeCompile(shader);
    shader.fragmentShader=shader.fragmentShader.replace("diffuseColor.rgb=cloth;",`
      vec3 yellow=vec3(1.,.48,.012);
      vec3 cocoa=vec3(.05,.019,.03);
      float band=cos((y-.76+.08*x*x)*19.);
      cloth=mix(yellow,cocoa,smoothstep(.11,.19,band));
      if(y<.58||y>1.49||tailoring.w<.045)cloth=cocoa;
      if(abs(tailoring.w-.052)<.011)cloth=yellow;
      vec2 p=vec2(tailoring.x,y-1.306);
      float r=length(p);
      if(z>.19&&r<.132+.022*cos(6.*atan(p.y,p.x))){
        cloth=r<.062?vec3(1.,.19,.044):vec3(1.,.94,.78);
      }
      diffuseColor.rgb=cloth;`);
  };

  const army=original.clone();
  army.customProgramCacheKey=()=>"popo-army-1";
  army.onBeforeCompile=shader=>{
    fabric.onBeforeCompile(shader);
    shader.fragmentShader=shader.fragmentShader.replace("diffuseColor.rgb=cloth;",`
      // Kamuflase loreng: bercak olive/cokelat dari fungsi gelombang bertumpuk.
      float n=sin(x*23.+y*17.)+sin(y*29.-x*13.)+sin((x+y)*37.+z*21.);
      vec3 camo=mix(vec3(.16,.20,.07),vec3(.30,.34,.14),smoothstep(-1.4,.2,n));
      camo=mix(camo,vec3(.42,.36,.18),smoothstep(.7,1.6,n));
      camo=mix(camo,vec3(.10,.13,.05),smoothstep(1.7,2.5,-n));
      cloth=camo;
      if(y<.60)cloth=mix(camo,vec3(.20,.22,.10),.55);
      if(abs(y-.86)<.066)cloth=vec3(.16,.12,.06);
      if(abs(abs(y-.86)-.057)<.006)cloth=vec3(.55,.48,.28);
      if(z>.19&&y>.93&&neck<1.6){
        if(x<.019)cloth=vec3(.12,.14,.06);
        float pocket=step(.14,x)*step(x,.34)*step(1.02,y)*step(y,1.24);
        if(pocket>0.)cloth=mix(cloth,vec3(.22,.26,.11),.8);
        if(x>.14&&x<.34&&abs(y-1.24)<.012)cloth=vec3(.55,.48,.28);
      }
      if(neck>1.59||tailoring.w<.057)cloth=vec3(.24,.29,.13);
      diffuseColor.rgb=cloth;`);
  };
  const dress=(style,t=0)=>{
    const on=style && style!=="off";
    if(style==="bee")parts??=beeParts(actor);
    parts?.(style==="bee",t);
    if(style==="army")gear??=armyParts(actor);
    gear?.(style==="army");
    body.material=style==='bee'?bee:style==='army'?army:on?fabric:original;
    body.geometry=on?geo:originalGeo;
    for(const o of bib)o.visible=!on;
  };
  dress.dispose=()=>{geo.dispose();fabric.dispose();bee.dispose();army.dispose()};
  return dress;
}
