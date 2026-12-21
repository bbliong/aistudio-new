import * as T from 'three'

export function buildDistrict({mesh,block:brick,beam:rail,tube:post,decks,padX,rand,plan,road}){
 let street=false
 const mark=o=>{o.userData.street=street;return o}
 const block=(...args)=>mark(brick(...args))
 const tube=(...args)=>mark(post(...args))
 const bend=([x,y,z])=>[x,y,z+(street&&road?road.offset(x):0)]
 const beam=(a,b,...args)=>rail(bend(a),bend(b),...args)
 const timber=0x67404a, dark=0x39304a, ochre=0xc77749, cream=0xffdfa4
 const plaster=[0xe0a475,0xffd69a,0xc17765,0xeaa985,0x8fbcb1]
 const tile=[0xb04b45,0xd06a49,0xb95845,0xaa5050,0xcd694d]
 const cloth=[],leaves=[],wheel=[],boats=[]
 const ball=new T.IcosahedronGeometry(1,1)
 function clump(x,y,z,r,c){
  const o=mesh(ball,c,x,y,z)
  o.scale.set(r,r*.74,r*.87)
  return mark(o)
 }
 function windows(x,y,z,w){
  for(let j=0;j<Math.floor(w);j++){
   const a=x+j-(Math.floor(w)-1)*.5
   block(a,y,z,.56,.91,.12,timber)
   block(a,y,z+.07,.43,.76,.06,rand()<.55?0xffc160:dark)
   block(a,y,z+.12,.05,.8,.04,timber)
   block(a,y-.44,z+.1,.72,.1,.25,timber)
   if(rand()<.42)clump(a,y-.38,z+.24,.24,0x64855a)
  }
 }
 for(const side of [-1,1]){
 const bank=side===1?9.6:6.65
 block(45,-2.1,side*(bank+1),142,3.2,5.2,0x827081)
 for(const [i,[u,w,h]] of plan.houses.entries()){
  const x=side===1?u+1.35:u,z=side*(bank+rand()*.69)
  if(side===1){
   block(x,h/2-1,z+1.4,w,h+2,2.8,plaster[(i+2)%5])
   block(x,h-.14,z,w,.23,.22,timber)
   for(let k=-1;k<=1;k++)block(x+k*w*.29,h-1,z,.5,1.04,.12,i%2?dark:cream)
   for(const k of [-1,1])block(x,h+.49,z+1.4+k*.98,w+.29,.23,2.34,tile[i%5]).rotation.x=k*.53
   continue
  }
  block(x,h/2-2,z-1.4,w,h+4,2.8,plaster[i%5])
  block(x,h-.22,z,w,.16,.23,timber)
  for(const k of [-1,1])block(x+k*(w/2-.12),h/2-2,z,.16,h+4,.15,timber)
  windows(x,h-1,z,w)
  if(h>2)windows(x,h-2.57,z,w)
  for(const k of [-1,1]){
   block(x,h+.49,z-1.4+k*.98,w+.29,.23,2.34,i%3?tile[i%5]:0x476578).rotation.x=k*.53
  }
  block(x+.3*w,h+1.1,z-1.1,.45,1.8,.5,timber)
  block(x+.3*w,h+2,z-1.1,.57,.16,.63,ochre)
 }
 }
 // Moored skiffs sit below the chase, visible from above and across the canal.
 for(const x of [-5,3,13.8,22,31,44,51]){
  const z=x===13.8||x===31?-3.76:5.57
  const hull=clump(x,-3.42,z,1,timber)
  hull.scale.set(1.59,.42,.63)
  const rim=clump(x,-3.26,z,1,ochre)
  rim.scale.set(1.46,.22,.56)
  const seat=block(x,-3.05,z,.37,.07,.94,cream)
  boats.push([hull,rim,seat].map(o=>[o,o.position.y]))
  tube(x+1.69,-2.52,z,.1,2.52,timber)
 }
 for(const [a,b] of plan.laundry){
  const point=u=>[a+(b-a)*u,1.68-.58*Math.sin(Math.PI*u),-6.17+.23*Math.sin(Math.PI*u)]
  for(let j=0;j<7;j++){
   beam(point(j/7),point((j+1)/7),.019,timber)
   if(j===0||j===6)continue
   const [x,y,z]=point((j+.5)/7)
   const h=.32+rand()*.54
   const o=block(x,y-h/2,z,(b-a)/8,h,.024,[cream,0xc75457,0x638e9a][j%3])
   cloth.push({o,y,z,h})
  }
 }
 for(const x of plan.trees){
  const z=x>48?-4.3:-5.53,h=1.4+rand()*1.6
  tube(x,h/2-2,z,.24,h+4,timber)
  for(let j=0;j<12;j++){
   const a=j*2.4,r=rand()*1.56
   clump(x+r*Math.sin(a),h+1-r*.62+rand()*.36,z+r*Math.cos(a),.72+rand()*.75,
    [0x356661,0x568260,0x99ab54,0xc4b561][j%4])
  }
  for(let j=0;j<8;j++)leaves.push([clump(x,0,z,.055,0xffb84d),x,h,z])
 }
 street=true
 // Narrow shopfronts open out onto the tiled roofs.
 for(const [i,[x,h]] of plan.alley.entries()){
  for(const s of [-1,1]){
   const z=s*1.66
   block(x,h/2-1.9,z+s*.93,1.59,h+3.8,1.86,plaster[(i+2+s)%5])
   block(x,h,z,1.69,.18,.66,tile[i])
   block(x-.72,h/2,z,.12,h,.14,timber)
   block(x,.69,z, .84,1.38,.12,timber)
   block(x,.72,z-s*.075,.61,1.18,.08,0x443043)
   block(x,1.5,z-s*.1,1.34,.12,.38,timber)
   block(x,h-.4,z,.64,.54,.13,cream)
   block(x,h-.4,z-s*.085,.07,.56,.12,timber)
   if(i%2===0){
    block(x+.54,1.26,z-s*.18,.16,.34,.16,0xffab41)
    block(x+.54,1.45,z-s*.18,.23,.07,.23,dark)
   }
  }
 }
 for(const [i,[l,r,y]] of decks.entries()){
  const kind=plan.route[i],x=(l+r)/2,w=r-l
  if(kind==='pier'||kind==='bridge'){
   const count=Math.ceil(w/.35)
   for(let k=0;k<count;k++){
    const u=l+(k+.5)*w/count
    block(u,-.08,rand()*.14,w/count-.018,.16,3.25+rand()*.23,k%3?0xa66549:0xbe8356)
   }
   for(const sign of [-1,1]){
    block(x,-.25,sign*1.28,w,.27,.24,timber)
    for(const u of [l+.24,r-.32]){
     tube(u,-1.76,sign*1.36,.16,4.08,timber)
     tube(u,.16,sign*1.36,.18,.15,ochre)
    }
    beam([r-.3,-1.65,sign*1.28],[x,-.29,sign*1.28],.13,timber)
   }
   continue
  }
  const roof=kind==='roof'

  if(roof){
   for(const k of [-1,1]){
    block(x,y-.49,k*1.94,w+.1,.14,1.31,0xa4453d).rotation.x=k*.66
    block(x,y-.9,k*2.42,w+.18,.17,.16,timber)
   }
   windows(x,y-1.63,1.67,w)
  }
  const n=Math.ceil(w/(roof?.45:.83)),dx=w/n
  for(let j=0;j<n;j++){
   const u=l+(j+.5)*dx
   block(u,y-2.3,0,dx+.001,4.2,3.32,roof?0xedb882:0x87728a)
   if(roof){
    for(const s of [-1,1])block(u,y-.2,s*1.88,dx,.12,.83,tile[j%5]).rotation.x=s*.55
   }
   for(let k=-3;k<=3;k++){
    const c=roof?tile[Math.floor(rand()*5)]:[0xc49c89,0xb09691,0xd9b59b,0xc6a698][Math.floor(rand()*4)]
    block(u,y-.105,k*.48,dx-.008,.21,.474,c)
   }
   if(roof)continue
   if(j%4===0){
    block(u,-1.96,1.7,.54,3.9,.46,0x957886)
    block(u,-.21,1.7,.72,.32,.61,0xd1a686)
   }
   if(rand()<.62)clump(u,.06,-1.67,.26+rand()*.31,0x637957)
   if(j%11===1&&kind!=='garden'&&Math.abs(u)>4){
    const h=.51+rand()*.25
    tube(u,h/2,-1.41,.29,h,0x985442)
    for(const t of [.18,.81])tube(u,h*t,-1.41,.31,.056,dark)
    for(let k=0;k<7;k++)clump(u+.18*Math.cos(k*3),h+.04,-1.41+.15*Math.sin(k),.096,k%2?0xffac39:0xbb3e33)
   }
  }
 }
 for(const [x,y,kind] of plan.obstacles??[]){
  if(kind==='hedge'){
   for(let i=-3;i<=3;i++)clump(x,y+.24,i*.4,.46,i%2?0x537955:0x94ae56)
  }else if(kind==='chimney'){
   block(x,y+.32,0,.46,.64,1.55,0xa45245)
   block(x,y+.66,0,.58,.11,1.66,timber)
  }else if(kind==='barrel'){
   for(let j=-1;j<=1;j++){
    tube(x,y+.32,j*.67,.32,.64,ochre)
    for(const h of [.09,.55])tube(x,y+h,j*.67,.33,.066,dark)
   }
  }else{
   const cart=kind==='cart',h=cart?.63:.41
   block(x,y+h/2,0,.53,h,1.78,ochre)
   for(const v of [.06,h-.06])block(x,y+v,0,.56,.074,1.8,timber)
   if(cart)for(let j=-5;j<=5;j++)clump(x,y+h,j*.14,.13,j%2?0xffae34:0xb93329)
  }
 }
 // Fruit stalls set back from the canopy and an orchard across the water.
 for(const [x,z] of plan.stalls){
  block(x,.36,z,1.82,.72,.67,timber)
  for(let k=0;k<3;k++){
   const u=x+(k-1)*.56
   block(u,.78,z,.55,.18,.62,ochre)
   for(let j=0;j<6;j++)clump(u+.16*(j%3-1),.91,z+(j<3?-.12:.12),.12,[0xbd3e30,0xffbc39,0x9bbb45][k])
  }
 }
 for(const [x,z] of plan.orchard){
  tube(x,1.12,z,.15,2.24,timber)
  for(let j=0;j<8;j++){
   const a=j*2.4
   clump(x+.76*Math.sin(a),2.35+Math.sin(j*7)*.42,z+.56*Math.cos(a),.84,j%2?0x94ae56:0x4e835f)
   clump(x+.83*Math.sin(a),1.96+Math.sin(j*7)*.42,z+.94*Math.cos(a),.129,0xff862d)
  }
  for(let j=0;j<9;j++)clump(x+rand()-.5,.12,z+.28*rand(),.18,j%2?0xf1866f:0xffcc62)
 }
 // Splintered leaves of a raised drawbridge, backed by the opposite abutment.
 for(let j=0;j<7;j++)block(padX+.12,.30,(j-3)*.45,2.34+rand()*.25,.24,.43,j%2?0xb0734e:0x995338).rotation.z=.09
 for(const k of [-1,1]){
  block(padX,.125,k*1.17,2.24,.24,.21,timber)
  beam([padX+1,-.23,k*1.22],[padX+2.53,-1.72,k*1.22],.13,timber)
  beam([decks.at(-1)[0]+.3,-.1,k*1.26],[decks.at(-1)[0]-1.08,-1.11,k*1.26],.17,timber)
 }
 street=false
 for(const [o] of leaves)o.userData.dynamic=true
 for(const boat of boats)for(const [o] of boat)o.userData.dynamic=true
 for(const {o} of cloth)o.userData.dynamic=true
 function awning(x){
  street=true
  for(const s of [-1,1]){
   tube(x+s*1.25,.89,-1.52,.065,1.78,timber)
   beam([x+s*1.25,1.78,-1.52],[x+s*1.25,1.1,1.29],.05,timber)
   block(x+s*1.25,.43,-1.45,.72,.86,.68,ochre)
  }
  for(let j=-3;j<=3;j++){
   const c=j%2?cream:0xb73245
   block(x+j*.4,1.48,-.12,.405,.055,2.9,c).rotation.x=.24
   block(x+j*.4,1.04,1.29,.4,.16,.05,c)
  }
 }
 function mill(x){
  street=false
  block(x,3.98,-3.42,6.65,2.34,3,cream)
  windows(x,4.02,-1.9,6.6)
  block(x,5.26,-3.42,7,.28,3.6,0x8f4241)
  const cx=x+.53,cy=-1.46
  mesh(new T.TorusGeometry(1.49,.15,6,32),timber,cx,cy,-1.41)
  tube(cx,cy,-1.52,.31,1.26,ochre).rotation.x=Math.PI/2
  for(let i=0;i<16;i++)wheel.push([block(cx,cy,-1.41,.15,.43,.84,ochre),block(cx,cy,-1.41,1.5,.13,.22,timber)])
  wheel.forEach(pair=>pair.forEach(o=>Object.assign(o.userData,{center:[cx,cy],dynamic:true})))
 }
 function update(t){
  boats.forEach((boat,i)=>boat.forEach(([o,y])=>{o.position.y=y+.062*Math.sin(t*2+i)}))
  cloth.forEach(({o,y,z,h},i)=>{
   const a=.42*Math.sin(t*4+i)+.23
   o.rotation.x=a
   o.position.setY(y-h/2*Math.cos(a)).setZ(z-h/2*Math.sin(a))
  })
  leaves.forEach(([o,x,h,z],i)=>{
   const u=(i*.173+t*.32)%1
   o.position.set(x+3*u,h*(1-u),z+1+Math.sin(i+t*2)*.53)
   o.rotation.z=t*5+i
  })
  wheel.forEach((pair,i)=>pair.forEach((o,k)=>{
   const [x,y]=o.userData.center,a=i*Math.PI/8+t*.58,r=k?.75:1.52
   o.position.set(x+r*Math.cos(a),y+r*Math.sin(a),-1.41)
   o.rotation.z=a
  }))
 }
 return {update,awning,mill}
}
