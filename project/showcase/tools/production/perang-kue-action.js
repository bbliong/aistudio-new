// Release, throwing cat, hand, destination, flight time, arc height.
export const rally=[
 [26.9,"cupi","L","ireng",.88,.58],[27.28,"bobol","L","ireng",.64,.34],
 [27.86,"ireng","R","bobol",.57,.52],[28.38,"cupi","R","bobol",.54,.45],
 [28.75,"bobol","L","cupi",.53,.76],[29.04,"ireng","R","cupi",.57,.36],
 [29.4,"cupi","R","bobol",.63,.7],[29.59,"bobol","L","ireng",.59,.44],
 [29.78,"ireng","R","bobol",.68,1.14]
];
export const releases=[[13.46,"bobol","L"],[23.5,"cupi","L"],[24.17,"cupi","R"],...rally];
export function directAction(script,film){
 const shots=script.camera;
 function replace(a,b,cuts){
   const from=shots.findIndex(s=>Math.abs(s[0]-a)<.001);
   const end=shots.findIndex(s=>Math.abs(s[0]-b)<.001);
   if(from<0||end<=from)throw Error("Batas shot tidak cocok");
   shots.splice(from,end-from,...cuts.map(([t,name,p,q,l,r,f,bank=0,track],i)=>
     [t,cuts[i+1]?.[0]??b,p,q,l,r,{name,fov:[f,f-2],bank,track}]));
 }
 replace(film(11.1),film(14.45),[
  [film(11.1),"Pilih potongan",[-.3,2.9,2.4],[-.66,2.55,2],[-.6,1.7,0],[-1,1.88,-.3],36],
  [23.54,"Tantangan Bobol",[.32,1.97,1.94],[.06,1.91,1.78],[-1.16,1.91,-.54],[-1.24,1.98,-.54],33],
  [26.53,"Tarik bahu",[-2.32,1.53,2.26],[-1.83,1.61,2.09],[-.79,1.93,-.4],[-.5,1.92,-.45],40,-.06],
  [27.55,"Ikuti potongan",[-.89,2.32,2.47],[1.35,2.21,2.42],[0,2,0],[1.26,2,0],39,.045,"slice"],
  [28.47,"Ireng mengelak",[.23,1.94,2.6],[.57,1.85,2.45],[1.19,1.96,-.4],[1.19,1.77,-.2],44,-.05],
  [29.48,"Pantulan ke Cupi",[1.36,2.82,2.25],[.38,2.34,1.86],[.94,1.5,.2],[0,2,-.56],40,0,"slice"]
 ]);
 replace(film(23.5),film(24.7),[
  [film(23.5),"Balasan kanan",[-.74,1.64,2.26],[.58,1.78,2.37],[.26,2,-.43],[1.31,1.88,-.38],42,-.045,"right"],
  [film(24.12),"Silang kiri",[1.1,2.86,2.55],[-.72,2.31,2.24],[-.12,2,-.45],[-1.34,1.94,-.37],44,.055,"left"]
 ]);
 replace(film(26.3),film(31),[
  [film(26.3),"Tiga arah",[.36,1.36,5.22],[-.35,1.78,5],[0,1.22,0],[0,1.46,0],39],
  [60.05,"Lintasan krim",[-1.74,1.24,2.34],[.68,1.57,2.64],[.32,1.47,0],[1.38,1.58,.32],46,-.08,0],
  [60.94,"Tembakan balik",[2.64,2.4,2.75],[.72,1.86,3.14],[.79,1.43,0],[-1.33,1.56,.14],45,.055,2],
  [61.72,"Silang dari atas",[0,5.88,2.14],[.58,5.62,2.37],[0,.98,0],[0,1.22,0],42,-.045],
  [62.51,"Awas atas!",[-.82,.58,4.29],[.18,.75,4.53],[0,1.58,0],[0,1.28,0],47,.035]
 ]);
 script.qaFrames=shots.map(([a,b])=>(a+b)/2);
}
