import * as T from 'three'

// Two scales of broken pencil strokes on tileable paper. Sample in set coordinates.
function graphite(){
 const c=document.createElement('canvas')
 c.width=c.height=512
 const ctx=c.getContext('2d')
 ctx.fillStyle='#fff'
 ctx.fillRect(0,0,512,512)
 let seed=175
 const random=()=> (seed=seed*16807%2147483647)/2147483647
 for(let i=0;i<3800;i++){
  const x=random()*512,y=random()*512,s=i<2600?1:-1
  const w=12+random()*57
  ctx.strokeStyle='rgba(28,14,54,'+(.12+random()*.47)+')'
  ctx.lineWidth=.7+random()*1.8
  for(const dx of [0,-512])for(const dy of [0,s*512]){
   ctx.beginPath()
   ctx.moveTo(x+dx,y+dy)
   ctx.quadraticCurveTo(x+dx+w*.46,y+dy-s*w*.36+random()*2,x+dx+w,y+dy-s*w*.74)
   ctx.stroke()
  }
 }
 const tex=new T.CanvasTexture(c)
 tex.wrapS=tex.wrapT=T.RepeatWrapping
 return tex
}

const finish=`
 vec3 P=inkPosition;
 vec2 paper=vec2(P.x+.51*P.z,P.y+.74*P.z);
 float hatch=1.-texture2D(strokes,paper*.43).r;
 float wash=texture2D(strokes,paper*.081).r;
 float depth=smoothstep(5.,25.,vFogDepth);
 float shade=dot(inverseTransformDirection(normal,viewMatrix),normalize(vec3(-.55,.73,.36)));
 float sun=smoothstep(.36,.41,shade+.11*wash);
 float shadowBand=sin(P.x*1.68+P.y*.68+P.z*.91)+.54*sin(P.x*3.33-P.z*.45);
 sun*=mix(.16,1.,smoothstep(-.45,-.37,shadowBand));
 vec3 hue=mix(vec3(.57,.59,.88),vec3(1.22,1.08,.91),sun);
 vec3 col=gl_FragColor.rgb*hue;
 col+=vec3(.10,.048,.15)*(1.-sun);
 col*=1.-(.36-.16*sun)*hatch-.13*(1.-wash);
 float ember=1.-smoothstep(-3.7,.2,P.y);
 col+=vec3(.01,.06,.09)*ember;
 if(P.y < -3.55){
  vec2 flow=P.xz+vec2(time*.67,-time*.17);
  float curl=sin(flow.x*.71+sin(flow.y*.83))+sin(flow.x*1.81+flow.y*.93)*.39;
  float stream=sin(3.*flow.y+curl*2.+sin(flow.x*.61+time)+.29*wash);
  float heat=stream+.61*cos(flow.x*.97-flow.y*.63+curl)+.24*hatch;
  col=mix(vec3(.16,.27,.42),vec3(.32,.65,.68),smoothstep(-1.5,1.,heat));
  col+=vec3(.62,.31,.14)*smoothstep(.91,1.13,heat);
 }
 float bounce=1.-smoothstep(.1,3.6,length(P-hero));
 col+=vec3(.47,.15,.025)*flare*bounce;
 vec3 mist=mix(vec3(.48,.42,.69),vec3(.99,.66,.55),smoothstep(12.,31.,vFogDepth));
 col=mix(col,mist,.92*depth+.14*smoothstep(3.,11.,vFogDepth));
 gl_FragColor.rgb=col;
`
export function castleInk(scene,sky,flags,path){
 const strokes={value:graphite()},hero={value:new T.Vector3()},flare={value:0}
 const seen=new Set(),time={value:0}
 scene.traverse(o=>{
  const m=o.material
  if(!m?.isMeshLambertMaterial||seen.has(m)||o.parent!==scene)return
  seen.add(m)
  m.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,{strokes,hero,flare,time})
   shader.vertexShader='varying vec3 inkPosition;\n'+shader.vertexShader.replace('#include <project_vertex>',
    '#include <project_vertex>\n inkPosition=(modelMatrix*vec4(transformed,1.)).xyz;')
   shader.fragmentShader='uniform sampler2D strokes; uniform vec3 hero; uniform float flare,time; varying vec3 inkPosition;\n'+shader.fragmentShader.replace('#include <fog_fragment>',finish)
  }
 })
 sky.material.uniforms.strokes=strokes
 const clock=sky.material.uniforms.clock={value:0}
 sky.material.fragmentShader='uniform sampler2D strokes;uniform float clock;\n'+sky.material.fragmentShader.replace('gl_FragColor=vec4(sky,1.);',`
   vec2 uv=vec2(atan(d.z,d.x)*.955,d.y*3.);
   float cloud=texture2D(strokes,uv*vec2(.32,1.6)-vec2(clock*.012,0.)).r;
   float bands=sin(uv.y*9.+.43*sin(uv.x*6.+clock*.22)+cloud*.46+.16*sin(uv.x*19.-clock*.48));
   sky=mix(vec3(1.,.73,.50),vec3(.28,.24,.53),smoothstep(-.08,.56,d.y));
   sky+=vec3(.24,.145,.085)*smoothstep(.52,.63,bands)*smoothstep(.04,.32,d.y);
   sky*=.89+.11*texture2D(strokes,uv).r;
   gl_FragColor=vec4(sky,1.);`)
 const cloth=new T.PlaneGeometry(1.58,.63,12,2).translate(.79,0,0)
 const banner=new T.MeshBasicMaterial({color:0xc12d49,side:T.DoubleSide})
 const pennants=flags.map(([x,y,z])=>{
  const flag=new T.Mesh(cloth.clone(),banner)
  flag.position.set(x,y,z)
  scene.add(flag)
  return flag
 })
 const birds=Array.from({length:15},()=>{
  const bird=new T.Group()
  const wing=new T.ConeGeometry(.095,.54,4).rotateZ(-Math.PI/2).translate(.26,0,0)
  const mat=new T.MeshBasicMaterial({color:0x352444})
  for(const sign of [-1,1]){
   const m=new T.Mesh(wing,mat)
   m.scale.set(sign,.64,1.3)
   bird.add(m)
  }
  scene.add(bird)
  return bird
 })
 return (t,position)=>{
  hero.value.copy(position)
  clock.value=t
  time.value=Math.floor(t*15)/15
  flare.value=0
  for(const [a,b] of [...path.breaths,...path.fireballs]){
   if(t>a&&t<b)flare.value=Math.sin(Math.PI*(t-a)/(b-a))*(.89+.11*Math.cos(41*t))
  }
  for(const flag of pennants){
   const p=flag.geometry.attributes.position
   for(let i=0;i<p.count;i++){
    const x=p.getX(i),a=flag.position.x+x*4.8-t*8.2
    p.setZ(i,.21*x*Math.sin(a))
    p.setY(i,cloth.attributes.position.getY(i)*(1-.39*x)+x*(.11*Math.cos(a)-.09))
   }
   p.needsUpdate=true
  }
  birds.forEach((bird,i)=>{
   bird.position.set(7+17*Math.floor(i/5)+(i%5)*.86-1.2*t,3.2+1.23*Math.sin(i*8+t*1.18),-6.7+.64*Math.cos(i+t))
   const flap=.64*Math.sin(t*11+i*5)
   bird.children[0].rotation.z=-flap
   bird.children[1].rotation.z=flap
  })
  return flare.value
 }
}
