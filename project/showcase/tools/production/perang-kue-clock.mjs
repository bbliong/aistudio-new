// Map authored animation beats to the uncompressed dialogue cut.
const beats=[[0,0],[5,5],[6.08,7.1],[8.7,13.45],[11.1,20.95],
 [12.43,24.35],[13.2,27.12],[13.46,27.55],[13.9,28.8],
 [14.45,30.35],[15.25,31.7],[17.75,38.7],[20.06,45.3],
 [20.84,47.8],[23.32,52.35],[23.5,52.85],[24.7,54.05],
 [26.28,58.75],[26.9,60.05],[29.78,62.93],[31,64.15],[32,66],
 [35.2,70.85],[38,78]];
function map(t,i){
 const k=beats.findIndex((b,n)=>n>0&&b[i]>=t);
 if(k<0)return beats.at(-1)[1-i];
 const a=beats[k-1],b=beats[k];
 return a[1-i]+(t-a[i])/(b[i]-a[i])*(b[1-i]-a[1-i]);
}
export const film=t=>map(t,0), pose=t=>map(t,1);
export const starts=[6,13.6,21,28.25,32.25,38.9,45.6,53.35,58.9,66,71];
