/* The rig: what a refrigerant holds and where it boils, worked out from the published equation for each one. Plain math, no drawing.

   const f=Rig.fluid('R-410A');        or 'R-134a'. Rig.fluid.names lists them all. null for one it does not know
   f.sat(40)        boiling at 40 °F: {p, hf, hg, sf, sg, vf, vg}, f for the liquid and g for the vapor
   f.tsat(118)      the temperature it boils at under 118 psig
   f.at(52,118)     vapor or liquid at a temperature and a pressure: {t, p, h, s, v, liquid}
   f.share(118,45)  how much of it is vapor, 0 to 1, when a pound holds 45 Btu at 118 psig
   f.dome()         the two edges of boiling, as lists of [h, p]: {liquid, vapor, top}
   f.loop(now)      the four corners of a running system from its readings, and the path of the squeeze between the first two

   °F, psig, Btu a pound, Btu a pound for each °F, cubic feet a pound. A pound of liquid at -40 °F counts as holding nothing, the way US tables do it.

   Where the numbers come from. Each one is a single equation for the Helmholtz energy, fitted to laboratory measurements:
     R-134a   Tillner-Roth and Baehr, J. Phys. Chem. Ref. Data 23 (1994) 657, the international standard
     R-410A   Lemmon, Int. J. Thermophysics 24 (2003) 991, which treats the blend as one fluid. Its bubble and dew points are less than 1 psi apart
   The coefficients are the ones the open CoolProp library carries. tests/rig_fluid.js checks the results against CoolProp and the pressure chart the lessons print. */
(function(root){
'use strict';
/* n, d, t and l are the terms n·δ^d·τ^t·e^(-δ^l) of the equation. lead, log, pow and pe are its ideal gas part. Tc in K, rho in mol a liter, M in grams a mole. */
const DATA={
 'R-134a':{Tc:374.18,rho:4.978830171,R:8.314471,M:102.032,w:.32684,pc:4056.29,lead:[-1.019535,9.047135],log:-1.629789,pow:[[-9.723916,-.5],[-3.92717,-.75]],pe:[],
  n:[.05586817,.498223,.02458698,.0008570145,.0004788584,-1.800808,.2671641,-.04781652,.01423987,.3324062,-.007485907,.0001017263,-.5184567,-.08692288,.2057144,-.005000457,.0004603262,-.003497836,.006995038,-.01452184,-.0001285458],
  d:[2,1,3,6,6,1,1,2,5,2,2,4,1,4,1,2,4,1,5,3,10],t:[-.5,0,0,0,1.5,1.5,2,2,1,3,5,1,5,5,6,10,10,10,18,22,50],l:[0,0,0,0,0,0,0,0,1,1,1,2,2,2,2,2,2,3,3,3,4]},
 'R-410A':{Tc:344.494,rho:6.324,R:8.314472,M:72.5854,w:.296,pc:4901.2,lead:[36.8871,7.15807],log:-1,pow:[[-46.87575,-.1]],pe:[[2.0623,2.02326],[5.9751,5.00154],[1.5612,11.2484]],
  n:[.987252,-1.03017,1.17666,-.138991,.00302373,-2.53639,-1.9668,-.83048,.172477,-.261116,-.0745473,.679757,-.652431,.0553849,-.071097,-.000875332,.020076,-.0139761,-.018511,.0171939,-.00482049],
  d:[1,1,1,2,5,1,2,3,5,5,5,1,1,4,4,9,2,2,4,5,6],t:[.44,1.2,2.97,2.95,.2,1.93,1.78,3,.2,.74,3,2.1,4.3,.25,7,4.7,13,16,25,17,7.4],l:[0,0,0,0,0,1,1,1,1,1,1,2,2,2,2,2,3,3,3,3,3]}
};
const K=t=>(t+459.67)/1.8,F=k=>k*1.8-459.67,PSI=6.894757,ATM=14.696,whole=Math.round,BTU=2.326,FT3=.0160184634;   // kJ/kg in a Btu/lb, and cubic feet a pound in a liter a kilogram

function make(q){
 const {R,M,Tc,rho:rc}=q,N=q.n.length;
 /** The equation and the slopes the rest is made from, at a temperature (K) and a density (mol a liter). */
 function part(T,r){
  const D=r/rc,y=Tc/T,lD=Math.log(D),ly=Math.log(y);let a=0,aD=0,aDD=0,ay=0;
  for(let i=0;i<N;i++){const l=q.l[i],dl=l?Math.pow(D,l):0,v=q.n[i]*Math.exp(q.d[i]*lD+q.t[i]*ly-dl),k=q.d[i]-l*dl;a+=v;aD+=v*k;aDD+=v*(k*(k-1)-l*l*dl);ay+=v*q.t[i]}
  let o=lD+q.lead[0]+q.lead[1]*y+q.log*ly,oy=q.lead[1]*y+q.log;for(const [n,t] of q.pow){const v=n*Math.pow(y,t);o+=v;oy+=v*t}for(const [n,u] of q.pe){const e=Math.exp(-u*y);o+=n*Math.log(1-e);oy+=n*u*y*e/(1-e)}
  // aD, aDD and ay are already multiplied by δ, δ² and τ
  return{p:r*R*T*(1+aD),dp:R*T*(1+2*aD+aDD),h:R*T*(oy+ay+aD+1)/M,s:R*(oy+ay-o-a)/M,v:1/(r*M)*1000}}
 /** The density that gives this pressure (kPa), looked for from the thin side for vapor and from the thick side for liquid. */
 function dense(T,p,liquid){
  let r=liquid?rc*(1+1.9*Math.pow(Math.max(.002,1-T/Tc),.32)+.9*(1-T/Tc)):p/(R*T);
  for(let i=0;i<60;i++){const c=part(T,r),step=c.dp>0?(p-c.p)/c.dp:liquid?r*.06:-r*.06,go=Math.max(-r*.25,Math.min(r*.25,step));r+=go;if(Math.abs(go)<r*1e-10)break}return r}
 /** Boiling: the one pressure where liquid and vapor are equally content (the same Gibbs energy). */
 function boil(T){let p=q.pc*Math.exp(5.3727*(1+q.w)*(1-Tc/T)),L,G;for(let i=0;i<30;i++){L=part(T,dense(T,p,true));G=part(T,dense(T,p,false));const dg=(G.h-T*G.s)-(L.h-T*L.s),go=dg*1000/(G.v-L.v);p-=go;if(Math.abs(go)<p*1e-9)break}return{p,L,G}}
 const at0=boil(K(-40)).L,h=x=>(x-at0.h)/BTU,s=x=>(x-at0.s)/BTU/1.8,gauge=p=>p/PSI-ATM,abs=g=>(g+ATM)*PSI,held=new Map;
 const sat=t=>{const key=Math.round(t*100);let o=held.get(key);if(!o){const b=boil(K(key/100));o={t:key/100,p:gauge(b.p),hf:h(b.L.h),hg:h(b.G.h),sf:s(b.L.s),sg:s(b.G.s),vf:b.L.v*FT3,vg:b.G.v*FT3};if(held.size>4000)held.clear();held.set(key,o)}return o};
 const hot=Math.floor((F(Tc)-3)/5)*5;let steps=null;
 /** Boiling points every 5 degrees, once. Between them the line is nearly straight when it is drawn as log pressure against 1/T. */
 const table=()=>steps||(steps=Array.from({length:(hot+60)/5+1},(_,i)=>sat(-60+i*5)));
 function tsat(g){const a=table(),y=Math.log(g+ATM),x=i=>1/K(a[i].t),L=i=>Math.log(a[i].p+ATM);let i=1;while(i<a.length-1&&a[i].p<g)i++;const T=1/(x(i-1)+(x(i)-x(i-1))*(y-L(i-1))/(L(i)-L(i-1)));let t=F(T);
  for(let n=0;n<2;n++){const o=sat(t),b=sat(t+.5);t+=(g-o.p)/((b.p-o.p)/.5)}return t}
 const at=(t,g)=>{const liquid=t<tsat(g),c=part(K(t),dense(K(t),abs(g),liquid));return{t,p:g,h:h(c.h),s:s(c.s),v:c.v*FT3,liquid}};
 const edge=g=>sat(Math.min(hot,tsat(g))),share=(g,H)=>{const e=edge(g);return(H-e.hf)/(e.hg-e.hf)};
 let dome=null;const api={
  sat,tsat,at,share,hot,critical:{t:F(Tc),p:gauge(q.pc)},
  dome(){if(!dome){const a=table().slice(),top=[];for(let t=hot+1;t<F(Tc)-.8;t+=.7)top.push(sat(t));const all=[...a,...top],e=all.at(-1);dome={liquid:all.map(o=>[o.hf,o.p]),vapor:all.map(o=>[o.hg,o.p]),top:[(e.hf+e.hg)/2,gauge(q.pc)]}}return dome},
  /** 1 into the compressor, 2 out of it, 3 liquid at the valve, 4 past the valve. squeeze: [h, p] points from 1 to 2, following the entropy. */
  loop({suction,head,suctionT,discharge,liquidT}){
   const one=at(Math.max(suctionT,tsat(suction)+.01),suction),two=at(Math.max(discharge,tsat(head)+.01),head),three=at(Math.min(liquidT,tsat(head)-.01),head),four={p:suction,h:three.h,t:tsat(suction),share:share(suction,three.h)},squeeze=[[one.h,one.p]];
   let t=one.t;for(let i=1;i<8;i++){const k=i/8,g=(one.p+ATM)*Math.pow((two.p+ATM)/(one.p+ATM),k)-ATM,want=one.s+(two.s-one.s)*k,low=tsat(g)+.02;t=Math.max(low,t+(two.t-t)/(9-i));for(let n=0;n<6;n++){const a=at(t,g),b=at(t+1,g),d=(want-a.s)/(b.s-a.s);t=Math.max(low,t+d);if(Math.abs(d)<.02)break}squeeze.push([at(t,g).h,g])}
   squeeze.push([two.h,two.p]);return{one,two,three,four,squeeze,picks:one.h-four.h,work:two.h-one.h,gives:two.h-three.h,
    /** The same three from the corners as they are shown, in whole Btu, so a student who subtracts gets what the page says. */
    shown:{picks:whole(one.h)-whole(four.h),work:whole(two.h)-whole(one.h),gives:whole(two.h)-whole(four.h)}}}};
 return api}

const made={},fluid=name=>DATA[name]?made[name]||(made[name]=make(DATA[name])):null;fluid.names=Object.keys(DATA);
if(typeof module!=='undefined'&&module.exports)module.exports=fluid;else(root.Rig=root.Rig||{}).fluid=fluid;
})(typeof window!=='undefined'?window:globalThis);
