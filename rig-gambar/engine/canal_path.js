// Course distance is shared with the original stunt clock. The lateral profile
// controls the street, the chase and the heading at each point along the route.
export function canalPath(keys){
 const tangent=keys.map(([x,z],i)=>{
  const a=keys[i-1],b=keys[i+1]
  if(!a||!b||(z-a[1])*(b[1]-z)<=0)return 0
  return (b[1]-a[1])/(b[0]-a[0])
 })
 function offset(x){
  if(x<=keys[0][0])return keys[0][1]
  const i=keys.findIndex(k=>k[0]>=x)
  if(i<0)return keys.at(-1)[1]
  const [a,y]=keys[i-1],[b,z]=keys[i],u=(x-a)/(b-a)
  return y+(z-y)*u*u*(3-2*u)+(b-a)*u*(1-u)*((1-u)*tangent[i-1]-u*tangent[i])
 }
 const heading=x=>-Math.atan((offset(x+.4)-offset(x-.4))/.8)
 const arc=[0],start=keys[0][0],step=.05
 for(let i=1;i<=(keys.at(-1)[0]-start)/step;i++){
  const x=start+i*step
  arc.push(arc[i-1]+Math.hypot(step,offset(x)-offset(x-step)))
 }
 function length(x){
  const u=(x-start)/step,i=Math.floor(u)
  if(i<0)return x-start
  if(i>=arc.length-1)return arc.at(-1)+(u-arc.length+1)*step
  return arc[i]+(arc[i+1]-arc[i])*(u-i)
 }
 return {offset,heading,length}
}
